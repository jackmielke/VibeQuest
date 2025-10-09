import { WORLDS, type WorldData } from './levels';

interface GameConfig {
  onScoreUpdate: (score: number) => void;
  onGameWon: () => void;
  onLifeLost: (livesRemaining: number) => void;
  onGameOver: () => void;
  onLevelComplete: (currentLevel: number, totalLevels: number) => void;
  onAllLevelsComplete: () => void;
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
  isDying?: boolean;
  deathTimer?: number;
  squashScale?: number;
}

interface Coin extends GameObject {
  collected: boolean;
  floatOffset: number;
}

interface Powerup extends GameObject {
  collected: boolean;
  powerupType: 'doubleJump';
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
  private powerups: Powerup[] = [];
  private goal: GameObject | null = null;
  private score = 0;
  private cameraX = 0;
  private lives = 3;
  private isInvulnerable = false;
  private invulnerabilityTimer = 0;
  private lastTime = 0;
  private particles: Particle[] = [];
  private currentWorld = 0;
  private startingWorld = 0;
  private currentWorldData: WorldData | null = null;
  
  // Powerup state
  private hasDoubleJump = false;
  private doubleJumpTimer = 0;
  private hasUsedDoubleJump = false;
  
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

  private playPowerupSound() {
    if (!this.audioContext) return;
    
    // Uplifting powerup sound - ascending notes
    const notes = [523, 659, 784, 1047]; // C5, E5, G5, C6
    notes.forEach((freq, i) => {
      const oscillator = this.audioContext!.createOscillator();
      const gainNode = this.audioContext!.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(this.audioContext!.destination);
      
      const startTime = this.audioContext!.currentTime + (i * 0.08);
      oscillator.frequency.setValueAtTime(freq, startTime);
      oscillator.type = 'sine';
      
      gainNode.gain.setValueAtTime(0.3, startTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + 0.2);
      
      oscillator.start(startTime);
      oscillator.stop(startTime + 0.2);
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

  init(startingWorld: number = 0) {
    this.startingWorld = startingWorld;
    this.loadWorld(startingWorld);
  }

  private loadWorld(worldIndex: number) {
    if (worldIndex >= WORLDS.length) {
      this.config.onAllLevelsComplete();
      this.stop();
      return;
    }

    this.currentWorld = worldIndex;
    const world = WORLDS[worldIndex];
    this.currentWorldData = world;

    // Clear existing world data
    this.platforms = [];
    this.coins = [];
    this.enemies = [];
    this.powerups = [];
    this.particles = [];

    // Set player start position
    this.player.x = world.playerStart.x;
    this.player.y = world.playerStart.y;
    this.player.velocityX = 0;
    this.player.velocityY = 0;
    this.cameraX = 0;

    // Load platforms
    world.platforms.forEach(p => {
      this.platforms.push({ ...p, type: 'platform' });
    });

    // Load coins
    world.coins.forEach(c => {
      this.coins.push({ ...c, type: 'coin', collected: false, floatOffset: 0 });
    });

    // Load enemies
    world.enemies.forEach(e => {
      this.enemies.push({ ...e, type: 'enemy' });
    });
    
    // Spawn double jump powerup (rare - 1 per level in a good spot)
    if (world.platforms.length > 3) {
      const platformIndex = Math.floor(world.platforms.length * 0.6); // Spawn on a platform ~60% through level
      const platform = world.platforms[platformIndex];
      this.powerups.push({
        x: platform.x + platform.width / 2 - 20,
        y: platform.y - 50,
        width: 40,
        height: 40,
        type: 'powerup',
        powerupType: 'doubleJump',
        collected: false,
        floatOffset: 0
      });
    }

    // Load goal
    this.goal = { ...world.goal, type: 'goal' };
  }

  private nextWorld() {
    this.currentWorld++;
    if (this.currentWorld >= WORLDS.length) {
      this.config.onAllLevelsComplete();
      this.stop();
    } else {
      this.config.onLevelComplete(this.currentWorld, WORLDS.length);
      this.loadWorld(this.currentWorld);
    }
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

    // Handle jumping with double jump support
    if (this.keys[' '] || this.keys['ArrowUp'] || this.touchControls.jump) {
      if (!this.player.isJumping) {
        // Regular jump
        this.player.velocityY = this.JUMP_FORCE;
        this.player.isJumping = true;
        this.hasUsedDoubleJump = false; // Reset double jump when on ground
        this.touchControls.jump = false;
        this.playJumpSound();
      } else if (this.hasDoubleJump && !this.hasUsedDoubleJump && this.player.isJumping) {
        // Double jump!
        this.player.velocityY = this.JUMP_FORCE * 0.9; // Slightly weaker than first jump
        this.hasUsedDoubleJump = true;
        this.touchControls.jump = false;
        this.playJumpSound();
        // Create sparkle effect
        this.createParticles(
          this.player.x + this.player.width / 2,
          this.player.y + this.player.height,
          12,
          ['#60a5fa', '#3b82f6', '#93c5fd', '#dbeafe']
        );
      }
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
    
    // Powerup collection
    for (const powerup of this.powerups) {
      if (!powerup.collected && this.checkCollision(this.player, powerup)) {
        powerup.collected = true;
        this.hasDoubleJump = true;
        this.doubleJumpTimer = 10; // 10 seconds duration
        this.playPowerupSound();
        // Spawn blue sparkle particles
        this.createParticles(
          powerup.x + powerup.width / 2, 
          powerup.y + powerup.height / 2, 
          20, 
          ['#60a5fa', '#3b82f6', '#93c5fd', '#dbeafe', '#ffffff']
        );
      }
    }
    
    // Update powerup timer
    if (this.hasDoubleJump) {
      this.doubleJumpTimer -= deltaTime;
      if (this.doubleJumpTimer <= 0) {
        this.hasDoubleJump = false;
        this.doubleJumpTimer = 0;
      }
    }

    // Enemy movement and collision
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i];
      
      // Handle death animation
      if (enemy.isDying) {
        enemy.deathTimer! -= deltaTime;
        // Squash down quickly (0.1s), then fade the rest
        if (enemy.deathTimer! > 0.2) {
          enemy.squashScale = 1 - ((0.3 - enemy.deathTimer!) / 0.1) * 0.8; // Squash to 20% height
        }
        
        if (enemy.deathTimer! <= 0) {
          this.enemies.splice(i, 1);
          continue;
        }
        // Skip movement and collision while dying
        continue;
      }
      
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
          // Stomp the enemy - trigger death animation!
          enemy.isDying = true;
          enemy.deathTimer = 0.3; // 0.3 seconds death animation
          enemy.squashScale = 1;
          
          // Create particle burst effect
          this.createParticles(
            enemy.x + enemy.width / 2, 
            enemy.y + enemy.height / 2, 
            12, 
            ['#a855f7', '#c084fc', '#e879f9', '#f0abfc'] // Purple particles for slime enemies
          );
          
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
      if (this.currentWorld === WORLDS.length - 1) {
        this.config.onGameWon();
        this.stop();
      } else {
        this.nextWorld();
      }
    }

    // Update invulnerability
    if (this.isInvulnerable) {
      this.invulnerabilityTimer -= deltaTime * 1000;
      if (this.invulnerabilityTimer <= 0) {
        this.isInvulnerable = false;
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

    // Draw themed background
    if (this.currentWorldData) {
      const gradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
      const colors = this.currentWorldData.theme.background.match(/hsl\([^)]+\)|#[0-9A-Fa-f]{6}/g) || ['#87CEEB', '#E0F6FF'];
      gradient.addColorStop(0, colors[0]);
      gradient.addColorStop(1, colors[1] || colors[0]);
      this.ctx.fillStyle = gradient;
      this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    } else if (this.images['background']) {
      const bgX = -this.cameraX * 0.3;
      this.ctx.drawImage(this.images['background'], bgX, 0, this.canvas.width * 2, this.canvas.height);
    }

    // Save context for camera
    this.ctx.save();
    this.ctx.translate(-this.cameraX, 0);

    // Draw themed platforms
    for (const platform of this.platforms) {
      const platformColor = this.currentWorldData?.theme.platformColor || '#4ade80';
      this.ctx.fillStyle = platformColor;
      this.ctx.shadowColor = platformColor + '40';
      this.ctx.shadowBlur = 10;
      this.ctx.fillRect(platform.x, platform.y, platform.width, platform.height);
      
      // Platform top highlight
      this.ctx.globalAlpha = 0.3;
      this.ctx.fillStyle = '#ffffff';
      this.ctx.fillRect(platform.x, platform.y, platform.width, 8);
      this.ctx.globalAlpha = 1;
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
    
    // Draw powerups
    for (const powerup of this.powerups) {
      if (!powerup.collected) {
        const floatY = powerup.y + Math.sin(time * 3 + powerup.floatOffset) * 8;
        const pulseScale = 1 + Math.sin(time * 4 + powerup.floatOffset) * 0.1;
        
        this.ctx.save();
        this.ctx.translate(powerup.x + powerup.width / 2, floatY + powerup.height / 2);
        this.ctx.scale(pulseScale, pulseScale);
        
        // Draw glowing aura
        const gradient = this.ctx.createRadialGradient(0, 0, 0, 0, 0, 25);
        gradient.addColorStop(0, '#60a5fa');
        gradient.addColorStop(0.5, '#3b82f6');
        gradient.addColorStop(1, 'rgba(59, 130, 246, 0.2)');
        
        this.ctx.fillStyle = gradient;
        this.ctx.shadowColor = '#3b82f6';
        this.ctx.shadowBlur = 20;
        this.ctx.beginPath();
        this.ctx.arc(0, 0, 20, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Draw double jump icon
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = 'bold 24px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.shadowColor = '#000000';
        this.ctx.shadowBlur = 5;
        this.ctx.fillText('⇈', 0, 0);
        
        this.ctx.restore();
      }
    }

    // Draw enemies
    for (const enemy of this.enemies) {
      if (this.images['slime']) {
        this.ctx.save();
        
        // Apply death animation effects
        if (enemy.isDying) {
          const opacity = Math.max(0, enemy.deathTimer! / 0.3);
          this.ctx.globalAlpha = opacity;
          
          // Apply squash effect
          const squashScale = enemy.squashScale || 1;
          const centerX = enemy.x + enemy.width / 2;
          const centerY = enemy.y + enemy.height;
          
          this.ctx.translate(centerX, centerY);
          this.ctx.scale(1 + (1 - squashScale) * 0.5, squashScale); // Wider when squashed
          this.ctx.translate(-centerX, -centerY);
        }
        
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

    // Draw player (with flashing effect when invulnerable and aura when double jump is active)
    if (this.images['player']) {
      this.ctx.save();
      
      // Draw double jump aura if active
      if (this.hasDoubleJump) {
        const auraIntensity = 0.3 + Math.sin(time * 4) * 0.2;
        const gradient = this.ctx.createRadialGradient(
          this.player.x + this.player.width / 2,
          this.player.y + this.player.height / 2,
          0,
          this.player.x + this.player.width / 2,
          this.player.y + this.player.height / 2,
          this.player.width * 0.8
        );
        gradient.addColorStop(0, `rgba(96, 165, 250, ${auraIntensity})`);
        gradient.addColorStop(1, 'rgba(96, 165, 250, 0)');
        
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(
          this.player.x - 10,
          this.player.y - 10,
          this.player.width + 20,
          this.player.height + 20
        );
      }
      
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
    this.score = 0;
    this.lives = 3;
    this.isInvulnerable = false;
    this.invulnerabilityTimer = 0;
    
    this.config.onScoreUpdate(0);
    this.config.onLifeLost(3);
    
    this.loadWorld(this.startingWorld);
    this.start();
  }

  getCurrentWorld(): number {
    return this.currentWorld + 1; // Return 1-indexed for display
  }

  getWorldName(): string {
    return this.currentWorldData?.name || '';
  }

  getTotalWorlds(): number {
    return WORLDS.length;
  }
}
