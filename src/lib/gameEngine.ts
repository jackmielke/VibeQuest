interface GameConfig {
  onScoreUpdate: (score: number) => void;
  onGameWon: () => void;
  onLifeLost: (livesRemaining: number) => void;
  onGameOver: () => void;
}

interface GameObject {
  x: number;
  y: number;
  width: number;
  height: number;
  type: string;
}

interface Player extends GameObject {
  velocityX: number;
  velocityY: number;
  isJumping: boolean;
  direction: 'left' | 'right';
}

interface Enemy extends GameObject {
  velocityX: number;
  direction: number;
}

interface Coin extends GameObject {
  collected: boolean;
  floatOffset: number;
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

interface PowerUp extends GameObject {
  powerType: 'speed' | 'jump';
  collected: boolean;
  floatOffset: number;
}

interface ActivePowerUp {
  type: 'speed' | 'jump';
  duration: number;
}

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private config: GameConfig;
  private animationId: number | null = null;
  private keys: { [key: string]: boolean } = {};
  private images: { [key: string]: HTMLImageElement } = {};
  private touchControls = { left: false, right: false, jump: false };
  private audioContext: AudioContext | null = null;
  private musicGainNode: GainNode | null = null;
  private musicOscillators: OscillatorNode[] = [];
  
  // Game state
  private player: Player;
  private platforms: GameObject[] = [];
  private coins: Coin[] = [];
  private enemies: Enemy[] = [];
  private powerUps: PowerUp[] = [];
  private activePowerUps: ActivePowerUp[] = [];
  private goal: GameObject | null = null;
  private score = 0;
  private cameraX = 0;
  private lives = 3;
  private isInvulnerable = false;
  private invulnerabilityTimer = 0;
  private lastTime = 0;
  private particles: Particle[] = [];
  
  // Constants (per second, not per frame)
  private readonly GRAVITY = 1000;
  private readonly BASE_JUMP_FORCE = -500;
  private readonly BASE_MOVE_SPEED = 300;
  private readonly FRICTION = 0.85;
  
  private get JUMP_FORCE(): number {
    return this.activePowerUps.some(p => p.type === 'jump') 
      ? this.BASE_JUMP_FORCE * 1.4 
      : this.BASE_JUMP_FORCE;
  }
  
  private get MOVE_SPEED(): number {
    return this.activePowerUps.some(p => p.type === 'speed') 
      ? this.BASE_MOVE_SPEED * 1.5 
      : this.BASE_MOVE_SPEED;
  }

  constructor(canvas: HTMLCanvasElement, config: GameConfig) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.config = config;
    
    this.player = {
      x: 100,
      y: 100,
      width: 50,
      height: 60,
      velocityX: 0,
      velocityY: 0,
      isJumping: false,
      direction: 'right',
      type: 'player',
    };

    this.setupEventListeners();
    this.initAudio();
  }

  private initAudio() {
    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.musicGainNode = this.audioContext.createGain();
      this.musicGainNode.connect(this.audioContext.destination);
      this.musicGainNode.gain.value = 0.15; // Lower volume for background music
    } catch (e) {
      console.warn('Web Audio API not supported');
    }
  }

  private startBackgroundMusic() {
    if (!this.audioContext || !this.musicGainNode) return;
    
    // Stop any existing music
    this.stopBackgroundMusic();
    
    // Hip hop beat with kick, snare, and hi-hat pattern
    const bpm = 90;
    const beatDuration = 60 / bpm; // Duration of one beat in seconds
    
    const createLoop = () => {
      const startTime = this.audioContext!.currentTime;
      
      // Kick drum pattern (beats 1 and 3)
      [0, 2].forEach(beat => {
        const kickTime = startTime + beat * beatDuration;
        const kickOsc = this.audioContext!.createOscillator();
        const kickGain = this.audioContext!.createGain();
        
        kickOsc.connect(kickGain);
        kickGain.connect(this.musicGainNode!);
        
        kickOsc.frequency.setValueAtTime(150, kickTime);
        kickOsc.frequency.exponentialRampToValueAtTime(50, kickTime + 0.05);
        kickOsc.type = 'sine';
        
        kickGain.gain.setValueAtTime(0.6, kickTime);
        kickGain.gain.exponentialRampToValueAtTime(0.01, kickTime + 0.15);
        
        kickOsc.start(kickTime);
        kickOsc.stop(kickTime + 0.15);
        this.musicOscillators.push(kickOsc);
      });
      
      // Snare on beat 2 and 4
      [1, 3].forEach(beat => {
        const snareTime = startTime + beat * beatDuration;
        const snareOsc = this.audioContext!.createOscillator();
        const snareGain = this.audioContext!.createGain();
        const noiseBuffer = this.audioContext!.createBuffer(1, this.audioContext!.sampleRate * 0.1, this.audioContext!.sampleRate);
        const noiseData = noiseBuffer.getChannelData(0);
        for (let i = 0; i < noiseData.length; i++) {
          noiseData[i] = Math.random() * 2 - 1;
        }
        const noise = this.audioContext!.createBufferSource();
        noise.buffer = noiseBuffer;
        
        snareOsc.connect(snareGain);
        noise.connect(snareGain);
        snareGain.connect(this.musicGainNode!);
        
        snareOsc.frequency.setValueAtTime(200, snareTime);
        snareOsc.type = 'triangle';
        
        snareGain.gain.setValueAtTime(0.4, snareTime);
        snareGain.gain.exponentialRampToValueAtTime(0.01, snareTime + 0.1);
        
        snareOsc.start(snareTime);
        snareOsc.stop(snareTime + 0.1);
        noise.start(snareTime);
        noise.stop(snareTime + 0.08);
        this.musicOscillators.push(snareOsc);
      });
      
      // Hi-hat pattern (8th notes)
      [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].forEach(beat => {
        const hatTime = startTime + beat * beatDuration;
        const hatOsc = this.audioContext!.createOscillator();
        const hatGain = this.audioContext!.createGain();
        
        hatOsc.connect(hatGain);
        hatGain.connect(this.musicGainNode!);
        
        hatOsc.frequency.setValueAtTime(8000, hatTime);
        hatOsc.type = 'square';
        
        const volume = beat % 1 === 0 ? 0.15 : 0.08; // Accent on quarter notes
        hatGain.gain.setValueAtTime(volume, hatTime);
        hatGain.gain.exponentialRampToValueAtTime(0.01, hatTime + 0.03);
        
        hatOsc.start(hatTime);
        hatOsc.stop(hatTime + 0.03);
        this.musicOscillators.push(hatOsc);
      });
      
      // Bass line (simple two-note pattern)
      const bassNotes = [110, 130]; // A2, C3
      [0, 2].forEach((beat, i) => {
        const bassTime = startTime + beat * beatDuration;
        const bassOsc = this.audioContext!.createOscillator();
        const bassGain = this.audioContext!.createGain();
        
        bassOsc.connect(bassGain);
        bassGain.connect(this.musicGainNode!);
        
        bassOsc.frequency.setValueAtTime(bassNotes[i % 2], bassTime);
        bassOsc.type = 'sawtooth';
        
        bassGain.gain.setValueAtTime(0.25, bassTime);
        bassGain.gain.setValueAtTime(0.25, bassTime + beatDuration - 0.05);
        bassGain.gain.exponentialRampToValueAtTime(0.01, bassTime + beatDuration);
        
        bassOsc.start(bassTime);
        bassOsc.stop(bassTime + beatDuration);
        this.musicOscillators.push(bassOsc);
      });
    };
    
    // Create initial loop
    createLoop();
    
    // Set up infinite looping every 4 beats
    const loopDuration = beatDuration * 4;
    const loopInterval = setInterval(() => {
      if (this.animationId) {
        createLoop();
      } else {
        clearInterval(loopInterval);
      }
    }, loopDuration * 1000);
  }

  private stopBackgroundMusic() {
    this.musicOscillators.forEach(osc => {
      try {
        osc.stop();
      } catch (e) {
        // Oscillator might already be stopped
      }
    });
    this.musicOscillators = [];
  }

  private playCoinSound() {
    if (!this.audioContext) return;
    
    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    // Mario-like coin sound frequencies
    oscillator.frequency.setValueAtTime(988, this.audioContext.currentTime);
    oscillator.frequency.setValueAtTime(1319, this.audioContext.currentTime + 0.1);
    
    oscillator.type = 'square';
    
    // Quick fade out
    gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.2);
    
    oscillator.start(this.audioContext.currentTime);
    oscillator.stop(this.audioContext.currentTime + 0.2);
  }

  private playJumpSound() {
    if (!this.audioContext) return;
    
    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    // Quick upward sweep for jump
    oscillator.frequency.setValueAtTime(200, this.audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(600, this.audioContext.currentTime + 0.1);
    
    oscillator.type = 'square';
    
    gainNode.gain.setValueAtTime(0.2, this.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.1);
    
    oscillator.start(this.audioContext.currentTime);
    oscillator.stop(this.audioContext.currentTime + 0.1);
  }

  private playDeathSound() {
    if (!this.audioContext) return;
    
    // Funny "bonk" sound - quick descending pitch
    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    // Quick downward sweep for comedic effect
    oscillator.frequency.setValueAtTime(300, this.audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(80, this.audioContext.currentTime + 0.15);
    
    oscillator.type = 'sine'; // Softer, less harsh
    
    // Quick fade out for "bonk" effect
    gainNode.gain.setValueAtTime(0.2, this.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.15);
    
    oscillator.start(this.audioContext.currentTime);
    oscillator.stop(this.audioContext.currentTime + 0.15);
  }

  private playLevelClearSound() {
    if (!this.audioContext) return;
    
    // Short, pleasant victory jingle (much shorter and quieter)
    const notes = [523, 659, 784]; // C, E, G
    const noteDuration = 0.12;
    
    notes.forEach((frequency, index) => {
      const oscillator = this.audioContext!.createOscillator();
      const gainNode = this.audioContext!.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(this.audioContext!.destination);
      
      oscillator.frequency.setValueAtTime(frequency, this.audioContext!.currentTime);
      oscillator.type = 'sine'; // Softer sine wave instead of square
      
      const startTime = this.audioContext!.currentTime + index * noteDuration;
      gainNode.gain.setValueAtTime(0.15, startTime); // Much quieter
      gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + noteDuration);
      
      oscillator.start(startTime);
      oscillator.stop(startTime + noteDuration);
    });
  }

  private playStompSound() {
    if (!this.audioContext) return;
    
    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    // Deep thump sound
    oscillator.frequency.setValueAtTime(120, this.audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(40, this.audioContext.currentTime + 0.1);
    
    oscillator.type = 'sine';
    
    gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.15);
    
    oscillator.start(this.audioContext.currentTime);
    oscillator.stop(this.audioContext.currentTime + 0.15);
  }

  private playPowerUpSound() {
    if (!this.audioContext) return;
    
    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    // Happy rising sound
    oscillator.frequency.setValueAtTime(400, this.audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(800, this.audioContext.currentTime + 0.15);
    
    oscillator.type = 'square';
    
    gainNode.gain.setValueAtTime(0.2, this.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.15);
    
    oscillator.start(this.audioContext.currentTime);
    oscillator.stop(this.audioContext.currentTime + 0.15);
  }

  private createParticles(x: number, y: number, count: number, colors: string[]) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const speed = 100 + Math.random() * 150;
      this.particles.push({
        x,
        y,
        velocityX: Math.cos(angle) * speed,
        velocityY: Math.sin(angle) * speed - 50,
        life: 1,
        maxLife: 1,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: 3 + Math.random() * 4,
      });
    }
  }

  private updateParticles(deltaTime: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const particle = this.particles[i];
      
      particle.x += particle.velocityX * deltaTime;
      particle.y += particle.velocityY * deltaTime;
      particle.velocityY += 500 * deltaTime; // Gravity
      particle.life -= deltaTime;
      
      if (particle.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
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
    this.createLevel();
  }

  private createLevel() {
    // Starting platform
    this.platforms.push({ x: 0, y: 500, width: 400, height: 100, type: 'platform' });
    
    // Floating platforms
    this.platforms.push({ x: 450, y: 450, width: 200, height: 30, type: 'platform' });
    this.platforms.push({ x: 700, y: 380, width: 180, height: 30, type: 'platform' });
    this.platforms.push({ x: 950, y: 320, width: 200, height: 30, type: 'platform' });
    this.platforms.push({ x: 1200, y: 400, width: 220, height: 30, type: 'platform' });
    this.platforms.push({ x: 1500, y: 450, width: 200, height: 30, type: 'platform' });
    this.platforms.push({ x: 1800, y: 380, width: 250, height: 30, type: 'platform' });
    this.platforms.push({ x: 2100, y: 320, width: 200, height: 30, type: 'platform' });
    this.platforms.push({ x: 2400, y: 400, width: 300, height: 100, type: 'platform' });
    
    // Coins
    this.coins.push({ x: 520, y: 400, width: 30, height: 30, type: 'coin', collected: false, floatOffset: 0 });
    this.coins.push({ x: 770, y: 330, width: 30, height: 30, type: 'coin', collected: false, floatOffset: 1 });
    this.coins.push({ x: 1020, y: 270, width: 30, height: 30, type: 'coin', collected: false, floatOffset: 2 });
    this.coins.push({ x: 1270, y: 350, width: 30, height: 30, type: 'coin', collected: false, floatOffset: 0.5 });
    this.coins.push({ x: 1570, y: 400, width: 30, height: 30, type: 'coin', collected: false, floatOffset: 1.5 });
    this.coins.push({ x: 1900, y: 330, width: 30, height: 30, type: 'coin', collected: false, floatOffset: 2.5 });
    this.coins.push({ x: 2170, y: 270, width: 30, height: 30, type: 'coin', collected: false, floatOffset: 0.8 });
    
    // Enemies
    this.enemies.push({ x: 750, y: 340, width: 40, height: 40, velocityX: 2, direction: 1, type: 'enemy' });
    this.enemies.push({ x: 1550, y: 410, width: 40, height: 40, velocityX: 2, direction: 1, type: 'enemy' });
    this.enemies.push({ x: 1850, y: 340, width: 40, height: 40, velocityX: 2, direction: -1, type: 'enemy' });
    
    // Power-ups
    this.powerUps.push({ x: 520, y: 350, width: 30, height: 30, type: 'powerup', powerType: 'speed', collected: false, floatOffset: 0 });
    this.powerUps.push({ x: 1320, y: 300, width: 30, height: 30, type: 'powerup', powerType: 'jump', collected: false, floatOffset: 1.5 });
    this.powerUps.push({ x: 2000, y: 280, width: 30, height: 30, type: 'powerup', powerType: 'speed', collected: false, floatOffset: 0.8 });
    
    // Goal
    this.goal = { x: 2550, y: 320, width: 80, height: 80, type: 'goal' };
  }

  private setupEventListeners() {
    window.addEventListener('keydown', (e) => {
      this.keys[e.key] = true;
      if (e.key === ' ' || e.key === 'ArrowUp') {
        e.preventDefault();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.key] = false;
    });
  }

  private handleInput(deltaTime: number) {
    if (this.keys['ArrowLeft'] || this.touchControls.left) {
      this.player.velocityX = -this.MOVE_SPEED;
      this.player.direction = 'left';
    } else if (this.keys['ArrowRight'] || this.touchControls.right) {
      this.player.velocityX = this.MOVE_SPEED;
      this.player.direction = 'right';
    } else {
      this.player.velocityX *= Math.pow(this.FRICTION, deltaTime * 60);
    }

    if ((this.keys[' '] || this.keys['ArrowUp'] || this.touchControls.jump) && !this.player.isJumping) {
      this.player.velocityY = this.JUMP_FORCE;
      this.player.isJumping = true;
      this.touchControls.jump = false; // Reset jump to prevent continuous jumping
      this.playJumpSound();
    }
  }

  setTouchControl(control: 'left' | 'right' | 'jump', active: boolean) {
    this.touchControls[control] = active;
  }

  private update(deltaTime: number) {
    this.handleInput(deltaTime);

    // Apply gravity
    this.player.velocityY += this.GRAVITY * deltaTime;

    // Update player position
    this.player.x += this.player.velocityX * deltaTime;
    this.player.y += this.player.velocityY * deltaTime;

    // Camera follows player
    this.cameraX = this.player.x - this.canvas.width / 3;
    if (this.cameraX < 0) this.cameraX = 0;

    // Platform collision
    this.player.isJumping = true;
    for (const platform of this.platforms) {
      if (this.checkCollision(this.player, platform)) {
        if (this.player.velocityY > 0 && this.player.y + this.player.height - this.player.velocityY <= platform.y) {
          this.player.y = platform.y - this.player.height;
          this.player.velocityY = 0;
          this.player.isJumping = false;
        }
      }
    }

    // Ground collision
    if (this.player.y + this.player.height > this.canvas.height) {
      this.player.y = this.canvas.height - this.player.height;
      this.player.velocityY = 0;
      this.player.isJumping = false;
    }

    // Coin collection
    for (const coin of this.coins) {
      if (!coin.collected && this.checkCollision(this.player, coin)) {
        coin.collected = true;
        this.score++;
        this.config.onScoreUpdate(this.score);
        this.playCoinSound();
        // Spawn golden sparkle particles
        this.createParticles(coin.x + coin.width / 2, coin.y + coin.height / 2, 8, ['#fbbf24', '#f59e0b', '#fde047', '#facc15']);
      }
    }

    // Power-up collection
    for (const powerUp of this.powerUps) {
      if (!powerUp.collected && this.checkCollision(this.player, powerUp)) {
        powerUp.collected = true;
        this.playPowerUpSound();
        // Add power-up effect
        this.activePowerUps.push({ type: powerUp.powerType, duration: 8 }); // 8 seconds
        // Spawn sparkle particles
        const colors = powerUp.powerType === 'speed' 
          ? ['#60a5fa', '#3b82f6', '#93c5fd', '#2563eb']
          : ['#a78bfa', '#8b5cf6', '#c4b5fd', '#7c3aed'];
        this.createParticles(powerUp.x + powerUp.width / 2, powerUp.y + powerUp.height / 2, 12, colors);
      }
    }

    // Enemy movement and collision
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i];
      enemy.x += enemy.velocityX * enemy.direction * deltaTime * 60;
      
      // Bounce off platform edges
      const onPlatform = this.platforms.find(p => 
        enemy.x + enemy.width / 2 >= p.x && 
        enemy.x + enemy.width / 2 <= p.x + p.width &&
        Math.abs(enemy.y + enemy.height - p.y) < 5
      );
      
      if (onPlatform) {
        if (enemy.x <= onPlatform.x || enemy.x + enemy.width >= onPlatform.x + onPlatform.width) {
          enemy.direction *= -1;
        }
      }

      // Player-enemy collision
      if (this.checkCollision(this.player, enemy) && !this.isInvulnerable) {
        // Check if player is jumping on enemy from above
        const isStomping = this.player.velocityY > 0 && 
                          this.player.y + this.player.height - 15 < enemy.y;
        
        if (isStomping) {
          // Stomp the enemy!
          this.enemies.splice(i, 1);
          this.score += 2; // Bonus points for stomping
          this.config.onScoreUpdate(this.score);
          this.playStompSound();
          // Small bounce for player
          this.player.velocityY = -300;
        } else {
          // Hit from the side - take damage
          this.loseLife();
        }
      }
    }

    // Goal collision
    if (this.goal && this.checkCollision(this.player, this.goal)) {
      this.playLevelClearSound();
      this.config.onGameWon();
      this.stop();
    }

    // Update invulnerability
    if (this.isInvulnerable) {
      this.invulnerabilityTimer -= deltaTime * 1000;
      if (this.invulnerabilityTimer <= 0) {
        this.isInvulnerable = false;
      }
    }

    // Update power-ups
    for (let i = this.activePowerUps.length - 1; i >= 0; i--) {
      this.activePowerUps[i].duration -= deltaTime;
      if (this.activePowerUps[i].duration <= 0) {
        this.activePowerUps.splice(i, 1);
      }
    }

    // Update particles
    this.updateParticles(deltaTime);
  }

  private loseLife() {
    this.lives--;
    this.playDeathSound();
    this.config.onLifeLost(this.lives);
    
    if (this.lives <= 0) {
      this.config.onGameOver();
      this.stop();
    } else {
      // Respawn with invulnerability
      this.player.x = 100;
      this.player.y = 100;
      this.player.velocityX = 0;
      this.player.velocityY = 0;
      this.isInvulnerable = true;
      this.invulnerabilityTimer = 2000; // 2 seconds
    }
  }

  private checkCollision(a: GameObject, b: GameObject): boolean {
    return (
      a.x < b.x + b.width &&
      a.x + a.width > b.x &&
      a.y < b.y + b.height &&
      a.y + a.height > b.y
    );
  }

  private render() {
    // Clear canvas
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // Draw background
    if (this.images['background']) {
      const bgX = -this.cameraX * 0.3;
      this.ctx.drawImage(this.images['background'], bgX, 0, this.canvas.width * 2, this.canvas.height);
    }

    // Save context for camera
    this.ctx.save();
    this.ctx.translate(-this.cameraX, 0);

    // Draw platforms
    for (const platform of this.platforms) {
      this.ctx.fillStyle = '#4ade80';
      this.ctx.shadowColor = 'rgba(74, 222, 128, 0.3)';
      this.ctx.shadowBlur = 10;
      this.ctx.fillRect(platform.x, platform.y, platform.width, platform.height);
      
      // Platform top highlight
      this.ctx.fillStyle = '#86efac';
      this.ctx.fillRect(platform.x, platform.y, platform.width, 8);
      this.ctx.shadowBlur = 0;
    }

    // Draw coins
    const time = Date.now() / 1000;
    for (const coin of this.coins) {
      if (!coin.collected) {
        const floatY = coin.y + Math.sin(time * 2 + coin.floatOffset) * 5;
        if (this.images['coin']) {
          this.ctx.save();
          this.ctx.shadowColor = 'rgba(250, 204, 21, 0.8)';
          this.ctx.shadowBlur = 20;
          this.ctx.drawImage(this.images['coin'], coin.x - 5, floatY - 5, coin.width + 10, coin.height + 10);
          this.ctx.restore();
        }
      }
    }

    // Draw power-ups
    for (const powerUp of this.powerUps) {
      if (!powerUp.collected) {
        const floatY = powerUp.y + Math.sin(time * 2 + powerUp.floatOffset) * 5;
        this.ctx.save();
        
        // Draw power-up as a mushroom-like shape
        const centerX = powerUp.x + powerUp.width / 2;
        const centerY = floatY + powerUp.height / 2;
        
        // Glow effect
        const color = powerUp.powerType === 'speed' ? '#3b82f6' : '#8b5cf6';
        this.ctx.shadowColor = color;
        this.ctx.shadowBlur = 15;
        
        // Cap (top part)
        this.ctx.fillStyle = color;
        this.ctx.beginPath();
        this.ctx.arc(centerX, centerY - 5, powerUp.width / 2, Math.PI, 0);
        this.ctx.fill();
        
        // Stem (bottom part)
        this.ctx.fillStyle = '#fef3c7';
        this.ctx.fillRect(centerX - powerUp.width / 6, centerY - 3, powerUp.width / 3, powerUp.height / 2);
        
        // White spots on cap
        this.ctx.fillStyle = 'white';
        this.ctx.beginPath();
        this.ctx.arc(centerX - 6, centerY - 8, 3, 0, Math.PI * 2);
        this.ctx.arc(centerX + 4, centerY - 8, 2.5, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.restore();
      }
    }

    // Draw enemies
    for (const enemy of this.enemies) {
      if (this.images['slime']) {
        this.ctx.save();
        if (enemy.direction < 0) {
          this.ctx.scale(-1, 1);
          this.ctx.drawImage(this.images['slime'], -enemy.x - enemy.width, enemy.y, enemy.width, enemy.height);
        } else {
          this.ctx.drawImage(this.images['slime'], enemy.x, enemy.y, enemy.width, enemy.height);
        }
        this.ctx.restore();
      }
    }

    // Draw goal
    if (this.goal && this.images['portal']) {
      this.ctx.save();
      this.ctx.shadowColor = 'rgba(168, 85, 247, 0.8)';
      this.ctx.shadowBlur = 30;
      const portalScale = 1 + Math.sin(time * 3) * 0.05;
      const scaledWidth = this.goal.width * portalScale;
      const scaledHeight = this.goal.height * portalScale;
      this.ctx.drawImage(
        this.images['portal'],
        this.goal.x - (scaledWidth - this.goal.width) / 2,
        this.goal.y - (scaledHeight - this.goal.height) / 2,
        scaledWidth,
        scaledHeight
      );
      this.ctx.restore();
    }

    // Draw power-up indicators
    if (this.activePowerUps.length > 0) {
      this.ctx.save();
      this.ctx.translate(this.cameraX, 0);
      
      let offsetY = 10;
      for (const powerUp of this.activePowerUps) {
        const color = powerUp.type === 'speed' ? '#3b82f6' : '#8b5cf6';
        const icon = powerUp.type === 'speed' ? '⚡' : '↑';
        
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        this.ctx.fillRect(10, offsetY, 120, 30);
        
        this.ctx.fillStyle = color;
        this.ctx.font = 'bold 20px Arial';
        this.ctx.fillText(icon, 20, offsetY + 22);
        
        this.ctx.fillStyle = 'white';
        this.ctx.font = '14px Arial';
        this.ctx.fillText(`${Math.ceil(powerUp.duration)}s`, 50, offsetY + 21);
        
        offsetY += 35;
      }
      
      this.ctx.restore();
    }

    // Draw particles
    for (const particle of this.particles) {
      this.ctx.save();
      const alpha = particle.life / particle.maxLife;
      this.ctx.globalAlpha = alpha;
      this.ctx.fillStyle = particle.color;
      this.ctx.shadowColor = particle.color;
      this.ctx.shadowBlur = 10;
      this.ctx.beginPath();
      this.ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.restore();
    }

    // Draw player (with flashing effect when invulnerable)
    if (this.images['player']) {
      this.ctx.save();
      
      // Flash effect during invulnerability
      if (this.isInvulnerable && Math.floor(this.invulnerabilityTimer / 10) % 2 === 0) {
        this.ctx.globalAlpha = 0.5;
      }
      
      if (this.player.direction === 'left') {
        this.ctx.scale(-1, 1);
        this.ctx.drawImage(this.images['player'], -this.player.x - this.player.width, this.player.y, this.player.width, this.player.height);
      } else {
        this.ctx.drawImage(this.images['player'], this.player.x, this.player.y, this.player.width, this.player.height);
      }
      this.ctx.restore();
    }

    // Restore context
    this.ctx.restore();
  }

  private gameLoop = (currentTime: number) => {
    if (!this.lastTime) this.lastTime = currentTime;
    const deltaTime = Math.min((currentTime - this.lastTime) / 1000, 0.1); // Cap at 100ms to prevent large jumps
    this.lastTime = currentTime;
    
    this.update(deltaTime);
    this.render();
    this.animationId = requestAnimationFrame(this.gameLoop);
  };

  start() {
    if (!this.animationId) {
      this.lastTime = 0;
      this.startBackgroundMusic();
      this.gameLoop(0);
    }
  }

  stop() {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
      this.stopBackgroundMusic();
    }
  }

  restart() {
    this.player.x = 100;
    this.player.y = 100;
    this.player.velocityX = 0;
    this.player.velocityY = 0;
    this.score = 0;
    this.cameraX = 0;
    this.lives = 3;
    this.isInvulnerable = false;
    this.invulnerabilityTimer = 0;
    this.particles = [];
    this.activePowerUps = [];
    
    // Recreate enemies
    this.enemies = [];
    this.enemies.push({ x: 750, y: 340, width: 40, height: 40, velocityX: 2, direction: 1, type: 'enemy' });
    this.enemies.push({ x: 1550, y: 410, width: 40, height: 40, velocityX: 2, direction: 1, type: 'enemy' });
    this.enemies.push({ x: 1850, y: 340, width: 40, height: 40, velocityX: 2, direction: -1, type: 'enemy' });
    
    for (const coin of this.coins) {
      coin.collected = false;
    }
    
    for (const powerUp of this.powerUps) {
      powerUp.collected = false;
    }
    
    this.config.onScoreUpdate(0);
    this.config.onLifeLost(3);
    this.start();
  }
}
