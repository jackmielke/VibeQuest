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
  private goal: GameObject | null = null;
  private score = 0;
  private cameraX = 0;
  private lives = 3;
  private isInvulnerable = false;
  private invulnerabilityTimer = 0;
  private lastTime = 0;
  
  // Constants (per second, not per frame)
  private readonly GRAVITY = 1000;
  private readonly JUMP_FORCE = -500;
  private readonly MOVE_SPEED = 300;
  private readonly FRICTION = 0.85;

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
    
    // Vibey chord progression: C major -> A minor -> F major -> G major
    const melodyPattern = [
      { notes: [261.63, 329.63, 392.00], duration: 2 },  // C major
      { notes: [220.00, 261.63, 329.63], duration: 2 },  // A minor
      { notes: [174.61, 220.00, 261.63], duration: 2 },  // F major
      { notes: [196.00, 246.94, 293.66], duration: 2 },  // G major
    ];
    
    const totalDuration = melodyPattern.reduce((sum, p) => sum + p.duration, 0);
    let currentTime = this.audioContext.currentTime;
    
    // Create looping pattern
    const createLoop = () => {
      melodyPattern.forEach(pattern => {
        pattern.notes.forEach((freq, i) => {
          const osc = this.audioContext!.createOscillator();
          const oscGain = this.audioContext!.createGain();
          
          osc.connect(oscGain);
          oscGain.connect(this.musicGainNode!);
          
          osc.frequency.value = freq;
          osc.type = 'sine';
          
          // Gentle fade in/out for smooth feel
          oscGain.gain.setValueAtTime(0, currentTime);
          oscGain.gain.linearRampToValueAtTime(0.08 / pattern.notes.length, currentTime + 0.1);
          oscGain.gain.setValueAtTime(0.08 / pattern.notes.length, currentTime + pattern.duration - 0.2);
          oscGain.gain.linearRampToValueAtTime(0, currentTime + pattern.duration);
          
          osc.start(currentTime);
          osc.stop(currentTime + pattern.duration);
          
          this.musicOscillators.push(osc);
        });
        
        currentTime += pattern.duration;
      });
    };
    
    // Create initial loop and set up recurring loops
    createLoop();
    
    // Set up infinite looping
    const loopInterval = setInterval(() => {
      if (this.animationId) {
        createLoop();
      } else {
        clearInterval(loopInterval);
      }
    }, totalDuration * 1000);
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
    
    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    // Descending sad sound
    oscillator.frequency.setValueAtTime(400, this.audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(200, this.audioContext.currentTime + 0.2);
    oscillator.frequency.exponentialRampToValueAtTime(100, this.audioContext.currentTime + 0.5);
    
    oscillator.type = 'sawtooth';
    
    gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.5);
    
    oscillator.start(this.audioContext.currentTime);
    oscillator.stop(this.audioContext.currentTime + 0.5);
  }

  private playLevelClearSound() {
    if (!this.audioContext) return;
    
    // Play a triumphant fanfare with multiple notes
    const notes = [523, 659, 784, 1047]; // C, E, G, C octave
    const noteDuration = 0.15;
    
    notes.forEach((frequency, index) => {
      const oscillator = this.audioContext!.createOscillator();
      const gainNode = this.audioContext!.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(this.audioContext!.destination);
      
      oscillator.frequency.setValueAtTime(frequency, this.audioContext!.currentTime);
      oscillator.type = 'square';
      
      const startTime = this.audioContext!.currentTime + index * noteDuration;
      gainNode.gain.setValueAtTime(0.3, startTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + noteDuration);
      
      oscillator.start(startTime);
      oscillator.stop(startTime + noteDuration);
    });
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
      }
    }

    // Enemy movement and collision
    for (const enemy of this.enemies) {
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
        this.loseLife();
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
    
    for (const coin of this.coins) {
      coin.collected = false;
    }
    
    this.config.onScoreUpdate(0);
    this.config.onLifeLost(3);
    this.start();
  }
}
