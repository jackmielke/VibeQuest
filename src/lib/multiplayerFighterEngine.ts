export interface FighterPlayer {
  id: 1 | 2;
  x: number;
  y: number;
  width: number;
  height: number;
  velocityX: number;
  velocityY: number;
  isJumping: boolean;
  direction: 'left' | 'right';
  health: number;
  maxHealth: number;
  isInvulnerable: boolean;
  invulnerabilityTimer: number;
  isShooting: boolean;
  shootCooldown: number;
}

export interface Projectile {
  x: number;
  y: number;
  width: number;
  height: number;
  velocityX: number;
  owner: 1 | 2;
}

interface Platform {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Particle {
  x: number;
  y: number;
  velocityX: number;
  velocityY: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface FighterConfig {
  onHealthUpdate: (player1Health: number, player2Health: number) => void;
  onGameOver: (winner: 1 | 2) => void;
  onScoreUpdate: (player1Score: number, player2Score: number) => void;
}

// Arena layout - symmetrical fighting stage
const ARENA: Platform[] = [
  // Main ground
  { x: 0, y: 520, width: 1000, height: 80 },
  // Left platform
  { x: 80, y: 380, width: 180, height: 25 },
  // Right platform
  { x: 740, y: 380, width: 180, height: 25 },
  // Center high platform
  { x: 400, y: 280, width: 200, height: 25 },
  // Left lower platform
  { x: 180, y: 450, width: 120, height: 20 },
  // Right lower platform
  { x: 700, y: 450, width: 120, height: 20 },
];

export class MultiplayerFighterEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private config: FighterConfig;
  private animationId: number | null = null;
  private keys: { [key: string]: boolean } = {};
  private images: { [key: string]: HTMLImageElement } = {};
  private audioContext: AudioContext | null = null;
  
  private player1: FighterPlayer;
  private player2: FighterPlayer;
  private projectiles: Projectile[] = [];
  private particles: Particle[] = [];
  private platforms: Platform[] = ARENA;
  private lastTime = 0;
  
  private player1Score = 0;
  private player2Score = 0;
  private roundWins = { 1: 0, 2: 0 };
  private maxRounds = 3;
  private isRoundOver = false;
  private roundEndTimer = 0;
  
  // Physics constants
  private readonly GRAVITY = 1200;
  private readonly JUMP_FORCE = -520;
  private readonly MOVE_SPEED = 350;
  private readonly FRICTION = 0.85;
  private readonly MAX_HEALTH = 100;
  private readonly PROJECTILE_SPEED = 600;
  private readonly PROJECTILE_DAMAGE = 10;
  private readonly SHOOT_COOLDOWN = 0.3; // seconds
  private readonly INVULNERABILITY_TIME = 0.5; // seconds

  constructor(canvas: HTMLCanvasElement, config: FighterConfig) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.config = config;
    
    // Initialize players on opposite sides
    this.player1 = this.createPlayer(1, 150, 400);
    this.player2 = this.createPlayer(2, 800, 400);
    
    this.setupEventListeners();
    this.initAudio();
  }

  private createPlayer(id: 1 | 2, x: number, y: number): FighterPlayer {
    return {
      id,
      x,
      y,
      width: 50,
      height: 60,
      velocityX: 0,
      velocityY: 0,
      isJumping: false,
      direction: id === 1 ? 'right' : 'left',
      health: this.MAX_HEALTH,
      maxHealth: this.MAX_HEALTH,
      isInvulnerable: false,
      invulnerabilityTimer: 0,
      isShooting: false,
      shootCooldown: 0,
    };
  }

  private initAudio() {
    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    } catch (e) {
      console.warn('Web Audio API not supported');
    }
  }

  private setupEventListeners() {
    const handleKeyDown = (e: KeyboardEvent) => {
      this.keys[e.code] = true;
      // Prevent scrolling
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
        e.preventDefault();
      }
    };
    
    const handleKeyUp = (e: KeyboardEvent) => {
      this.keys[e.code] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
  }

  async loadImage(src: string, key: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        this.images[key] = img;
        resolve();
      };
      img.onerror = reject;
      img.src = src;
    });
  }

  init() {
    this.resetRound();
  }

  private resetRound() {
    this.player1 = this.createPlayer(1, 150, 400);
    this.player2 = this.createPlayer(2, 800, 400);
    this.projectiles = [];
    this.particles = [];
    this.isRoundOver = false;
    this.roundEndTimer = 0;
    this.config.onHealthUpdate(this.player1.health, this.player2.health);
  }

  start() {
    if (this.audioContext?.state === 'suspended') {
      this.audioContext.resume();
    }
    this.lastTime = performance.now();
    this.gameLoop();
  }

  stop() {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }

  private gameLoop = () => {
    const currentTime = performance.now();
    const deltaTime = Math.min((currentTime - this.lastTime) / 1000, 0.05);
    this.lastTime = currentTime;

    this.update(deltaTime);
    this.render();

    this.animationId = requestAnimationFrame(this.gameLoop);
  };

  private update(dt: number) {
    if (this.isRoundOver) {
      this.roundEndTimer -= dt;
      if (this.roundEndTimer <= 0) {
        // Check for match winner
        if (this.roundWins[1] >= 2 || this.roundWins[2] >= 2) {
          const winner = this.roundWins[1] >= 2 ? 1 : 2;
          this.config.onGameOver(winner);
          return;
        }
        this.resetRound();
      }
      return;
    }

    // Update players
    this.updatePlayer(this.player1, dt, {
      left: 'KeyA',
      right: 'KeyD',
      jump: 'KeyW',
      shoot: 'Space',
    });
    
    this.updatePlayer(this.player2, dt, {
      left: 'ArrowLeft',
      right: 'ArrowRight',
      jump: 'ArrowUp',
      shoot: 'Enter',
    });

    // Update projectiles
    this.updateProjectiles(dt);

    // Update particles
    this.updateParticles(dt);

    // Check collisions
    this.checkProjectileCollisions();

    // Check for round end
    if (this.player1.health <= 0 || this.player2.health <= 0) {
      const winner = this.player1.health > 0 ? 1 : 2;
      this.roundWins[winner]++;
      this.isRoundOver = true;
      this.roundEndTimer = 2; // 2 second pause
      this.config.onScoreUpdate(this.roundWins[1], this.roundWins[2]);
    }
  }

  private updatePlayer(player: FighterPlayer, dt: number, controls: { left: string; right: string; jump: string; shoot: string }) {
    // Handle invulnerability
    if (player.isInvulnerable) {
      player.invulnerabilityTimer -= dt;
      if (player.invulnerabilityTimer <= 0) {
        player.isInvulnerable = false;
      }
    }

    // Handle shoot cooldown
    if (player.shootCooldown > 0) {
      player.shootCooldown -= dt;
    }

    // Movement
    if (this.keys[controls.left]) {
      player.velocityX = -this.MOVE_SPEED;
      player.direction = 'left';
    } else if (this.keys[controls.right]) {
      player.velocityX = this.MOVE_SPEED;
      player.direction = 'right';
    } else {
      player.velocityX *= this.FRICTION;
    }

    // Jumping
    if (this.keys[controls.jump] && !player.isJumping) {
      player.velocityY = this.JUMP_FORCE;
      player.isJumping = true;
      this.playJumpSound();
    }

    // Shooting
    if (this.keys[controls.shoot] && player.shootCooldown <= 0) {
      this.shoot(player);
      player.shootCooldown = this.SHOOT_COOLDOWN;
    }

    // Apply gravity
    player.velocityY += this.GRAVITY * dt;

    // Update position
    player.x += player.velocityX * dt;
    player.y += player.velocityY * dt;

    // Platform collisions
    for (const platform of this.platforms) {
      if (this.checkPlatformCollision(player, platform)) {
        // Landing on top
        if (player.velocityY > 0 && player.y + player.height - player.velocityY * dt <= platform.y + 5) {
          player.y = platform.y - player.height;
          player.velocityY = 0;
          player.isJumping = false;
        }
        // Hitting from below
        else if (player.velocityY < 0 && player.y - player.velocityY * dt >= platform.y + platform.height - 5) {
          player.y = platform.y + platform.height;
          player.velocityY = 0;
        }
      }
    }

    // Keep player in bounds
    player.x = Math.max(0, Math.min(this.canvas.width - player.width, player.x));
    
    // Fall off screen - take damage
    if (player.y > this.canvas.height) {
      player.y = 100;
      player.x = player.id === 1 ? 150 : 800;
      player.velocityY = 0;
      this.takeDamage(player, 20);
    }
  }

  private checkPlatformCollision(player: FighterPlayer, platform: Platform): boolean {
    return (
      player.x < platform.x + platform.width &&
      player.x + player.width > platform.x &&
      player.y < platform.y + platform.height &&
      player.y + player.height > platform.y
    );
  }

  private shoot(player: FighterPlayer) {
    const projectile: Projectile = {
      x: player.direction === 'right' ? player.x + player.width : player.x - 20,
      y: player.y + player.height / 2 - 10,
      width: 20,
      height: 10,
      velocityX: player.direction === 'right' ? this.PROJECTILE_SPEED : -this.PROJECTILE_SPEED,
      owner: player.id,
    };
    this.projectiles.push(projectile);
    this.playShootSound();
    
    // Create muzzle flash particles
    for (let i = 0; i < 5; i++) {
      this.particles.push({
        x: projectile.x,
        y: projectile.y + 5,
        velocityX: (Math.random() - 0.5) * 200 + projectile.velocityX * 0.3,
        velocityY: (Math.random() - 0.5) * 100,
        life: 0.2,
        maxLife: 0.2,
        color: player.id === 1 ? '#00ffff' : '#ff6600',
        size: 4 + Math.random() * 4,
      });
    }
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      proj.x += proj.velocityX * dt;
      
      // Remove if off screen
      if (proj.x < -50 || proj.x > this.canvas.width + 50) {
        this.projectiles.splice(i, 1);
      }
    }
  }

  private checkProjectileCollisions() {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      const target = proj.owner === 1 ? this.player2 : this.player1;
      
      if (this.checkCollision(proj, target) && !target.isInvulnerable) {
        this.takeDamage(target, this.PROJECTILE_DAMAGE);
        this.projectiles.splice(i, 1);
        
        // Hit particles
        for (let j = 0; j < 10; j++) {
          this.particles.push({
            x: proj.x,
            y: proj.y,
            velocityX: (Math.random() - 0.5) * 300,
            velocityY: (Math.random() - 0.5) * 300,
            life: 0.3,
            maxLife: 0.3,
            color: '#ff4444',
            size: 3 + Math.random() * 5,
          });
        }
      }
    }
  }

  private checkCollision(a: { x: number; y: number; width: number; height: number }, b: { x: number; y: number; width: number; height: number }): boolean {
    return (
      a.x < b.x + b.width &&
      a.x + a.width > b.x &&
      a.y < b.y + b.height &&
      a.y + a.height > b.y
    );
  }

  private takeDamage(player: FighterPlayer, damage: number) {
    if (player.isInvulnerable) return;
    
    player.health = Math.max(0, player.health - damage);
    player.isInvulnerable = true;
    player.invulnerabilityTimer = this.INVULNERABILITY_TIME;
    
    this.config.onHealthUpdate(this.player1.health, this.player2.health);
    this.playHitSound();
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.velocityX * dt;
      p.y += p.velocityY * dt;
      p.velocityY += 400 * dt; // gravity on particles
      p.life -= dt;
      
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  private render() {
    const ctx = this.ctx;
    const canvas = this.canvas;

    // Clear and draw background
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, '#1a1a2e');
    gradient.addColorStop(1, '#16213e');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw platforms
    for (const platform of this.platforms) {
      ctx.fillStyle = '#4a5568';
      ctx.fillRect(platform.x, platform.y, platform.width, platform.height);
      
      // Platform highlight
      ctx.fillStyle = '#718096';
      ctx.fillRect(platform.x, platform.y, platform.width, 4);
    }

    // Draw particles
    for (const p of this.particles) {
      const alpha = p.life / p.maxLife;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Draw projectiles
    for (const proj of this.projectiles) {
      const color = proj.owner === 1 ? '#00ffff' : '#ff6600';
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 10;
      ctx.fillRect(proj.x, proj.y, proj.width, proj.height);
      ctx.shadowBlur = 0;
    }

    // Draw players
    this.renderPlayer(this.player1, '#00aaff');
    this.renderPlayer(this.player2, '#ff6600');

    // Draw UI
    this.renderUI();

    // Draw round over message
    if (this.isRoundOver) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 48px Arial';
      ctx.textAlign = 'center';
      const winner = this.player1.health > 0 ? 'Player 1' : 'Player 2';
      ctx.fillText(`${winner} wins the round!`, canvas.width / 2, canvas.height / 2);
      
      ctx.font = '24px Arial';
      ctx.fillText(`Round ${this.roundWins[1] + this.roundWins[2]} - Score: P1 ${this.roundWins[1]} - P2 ${this.roundWins[2]}`, canvas.width / 2, canvas.height / 2 + 50);
    }
  }

  private renderPlayer(player: FighterPlayer, color: string) {
    const ctx = this.ctx;
    
    // Invulnerability flash
    if (player.isInvulnerable && Math.floor(performance.now() / 100) % 2 === 0) {
      ctx.globalAlpha = 0.5;
    }

    // Draw player sprite or colored rectangle
    if (this.images[`player${player.id}`]) {
      ctx.save();
      if (player.direction === 'left') {
        ctx.scale(-1, 1);
        ctx.drawImage(
          this.images[`player${player.id}`],
          -player.x - player.width,
          player.y,
          player.width,
          player.height
        );
      } else {
        ctx.drawImage(
          this.images[`player${player.id}`],
          player.x,
          player.y,
          player.width,
          player.height
        );
      }
      ctx.restore();
    } else {
      // Fallback: colored rectangle with face
      ctx.fillStyle = color;
      ctx.fillRect(player.x, player.y, player.width, player.height);
      
      // Simple face
      ctx.fillStyle = '#ffffff';
      const eyeY = player.y + 15;
      const eyeSize = 6;
      ctx.beginPath();
      ctx.arc(player.x + 15, eyeY, eyeSize, 0, Math.PI * 2);
      ctx.arc(player.x + 35, eyeY, eyeSize, 0, Math.PI * 2);
      ctx.fill();
    }
    
    ctx.globalAlpha = 1;

    // Health bar above player
    const barWidth = 50;
    const barHeight = 6;
    const barX = player.x;
    const barY = player.y - 15;
    
    ctx.fillStyle = '#333';
    ctx.fillRect(barX, barY, barWidth, barHeight);
    
    const healthPercent = player.health / player.maxHealth;
    const healthColor = healthPercent > 0.5 ? '#22c55e' : healthPercent > 0.25 ? '#eab308' : '#ef4444';
    ctx.fillStyle = healthColor;
    ctx.fillRect(barX, barY, barWidth * healthPercent, barHeight);
    
    // Player label
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(`P${player.id}`, player.x + player.width / 2, barY - 5);
  }

  private renderUI() {
    const ctx = this.ctx;
    
    // Health bars at top
    const barWidth = 300;
    const barHeight = 25;
    const margin = 50;
    
    // Player 1 health (left side)
    ctx.fillStyle = '#333';
    ctx.fillRect(margin, 20, barWidth, barHeight);
    const health1Percent = this.player1.health / this.player1.maxHealth;
    ctx.fillStyle = health1Percent > 0.5 ? '#00aaff' : health1Percent > 0.25 ? '#eab308' : '#ef4444';
    ctx.fillRect(margin, 20, barWidth * health1Percent, barHeight);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(margin, 20, barWidth, barHeight);
    
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(`P1: ${Math.ceil(this.player1.health)}%`, margin + 10, 40);

    // Player 2 health (right side)
    const p2BarX = this.canvas.width - margin - barWidth;
    ctx.fillStyle = '#333';
    ctx.fillRect(p2BarX, 20, barWidth, barHeight);
    const health2Percent = this.player2.health / this.player2.maxHealth;
    ctx.fillStyle = health2Percent > 0.5 ? '#ff6600' : health2Percent > 0.25 ? '#eab308' : '#ef4444';
    ctx.fillRect(p2BarX + barWidth * (1 - health2Percent), 20, barWidth * health2Percent, barHeight);
    ctx.strokeStyle = '#ffffff';
    ctx.strokeRect(p2BarX, 20, barWidth, barHeight);
    
    ctx.textAlign = 'right';
    ctx.fillText(`P2: ${Math.ceil(this.player2.health)}%`, p2BarX + barWidth - 10, 40);

    // Round score in center
    ctx.textAlign = 'center';
    ctx.font = 'bold 28px Arial';
    ctx.fillText(`${this.roundWins[1]} - ${this.roundWins[2]}`, this.canvas.width / 2, 42);
    
    // Controls hint at bottom
    ctx.font = '14px Arial';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.fillText('P1: WASD + Space to shoot | P2: Arrow Keys + Enter to shoot', this.canvas.width / 2, this.canvas.height - 15);
  }

  // Sound effects
  private playJumpSound() {
    if (!this.audioContext) return;
    const osc = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();
    osc.connect(gain);
    gain.connect(this.audioContext.destination);
    osc.frequency.setValueAtTime(300, this.audioContext.currentTime);
    osc.frequency.exponentialRampToValueAtTime(600, this.audioContext.currentTime + 0.1);
    osc.type = 'square';
    gain.gain.setValueAtTime(0.1, this.audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.1);
    osc.start();
    osc.stop(this.audioContext.currentTime + 0.1);
  }

  private playShootSound() {
    if (!this.audioContext) return;
    const osc = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();
    osc.connect(gain);
    gain.connect(this.audioContext.destination);
    osc.frequency.setValueAtTime(800, this.audioContext.currentTime);
    osc.frequency.exponentialRampToValueAtTime(200, this.audioContext.currentTime + 0.08);
    osc.type = 'sawtooth';
    gain.gain.setValueAtTime(0.15, this.audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.08);
    osc.start();
    osc.stop(this.audioContext.currentTime + 0.08);
  }

  private playHitSound() {
    if (!this.audioContext) return;
    const osc = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();
    osc.connect(gain);
    gain.connect(this.audioContext.destination);
    osc.frequency.setValueAtTime(150, this.audioContext.currentTime);
    osc.frequency.exponentialRampToValueAtTime(50, this.audioContext.currentTime + 0.15);
    osc.type = 'sine';
    gain.gain.setValueAtTime(0.2, this.audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.15);
    osc.start();
    osc.stop(this.audioContext.currentTime + 0.15);
  }

  restart() {
    this.roundWins = { 1: 0, 2: 0 };
    this.player1Score = 0;
    this.player2Score = 0;
    this.config.onScoreUpdate(0, 0);
    this.resetRound();
  }
}
