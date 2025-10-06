import { useEffect, useRef, useState } from 'react';
import { GameEngine } from '@/lib/gameEngine';
import robotSprite from '@/assets/robot-player.png';
import coinSprite from '@/assets/vibe-coin.png';
import slimeSprite from '@/assets/slime-enemy.png';
import portalSprite from '@/assets/goal-portal.png';
import skyBackground from '@/assets/sky-background.png';

export const Game = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameEngineRef = useRef<GameEngine | null>(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [isGameWon, setIsGameWon] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [isGameStarted, setIsGameStarted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768 || 'ontouchstart' in window);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    if (!canvasRef.current || !isGameStarted) return;

    const canvas = canvasRef.current;
    const game = new GameEngine(canvas, {
      onScoreUpdate: setScore,
      onGameWon: () => setIsGameWon(true),
      onLifeLost: setLives,
      onGameOver: () => setIsGameOver(true),
    });

    // Load all sprites
    Promise.all([
      game.loadImage(robotSprite, 'player'),
      game.loadImage(coinSprite, 'coin'),
      game.loadImage(slimeSprite, 'slime'),
      game.loadImage(portalSprite, 'portal'),
      game.loadImage(skyBackground, 'background'),
    ]).then(() => {
      game.init();
      game.start();
    });

    gameEngineRef.current = game;

    return () => {
      game.stop();
    };
  }, [isGameStarted]);

  const handleRestart = () => {
    setIsGameWon(false);
    setIsGameOver(false);
    setScore(0);
    setLives(3);
    if (gameEngineRef.current) {
      gameEngineRef.current.restart();
    }
  };

  const handleStart = () => {
    setIsGameStarted(true);
  };

  if (!isGameStarted) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-gradient-to-b from-game-sky-start to-game-sky-end overflow-hidden">
        {/* Animated background elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-20 left-10 w-32 h-32 bg-primary/20 rounded-full blur-3xl animate-pulse" />
          <div className="absolute top-40 right-20 w-40 h-40 bg-accent/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
          <div className="absolute bottom-20 left-1/4 w-36 h-36 bg-primary/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }} />
          <div className="absolute bottom-40 right-1/3 w-44 h-44 bg-accent/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1.5s' }} />
        </div>
        
        <div className="flex items-center justify-center gap-12 max-w-6xl mx-auto relative z-10">
          {/* Hero Image Section */}
          <div className="flex-1 relative">
            <div className="relative w-full aspect-square max-w-md mx-auto">
              <img 
                src={robotSprite} 
                alt="Robot Explorer" 
                className="absolute bottom-0 left-1/2 -translate-x-1/2 w-48 h-48 object-contain pixelated"
                style={{ imageRendering: 'pixelated' }}
              />
              <img 
                src={coinSprite} 
                alt="Vibe Coin" 
                className="absolute top-12 right-12 w-20 h-20 object-contain pixelated animate-[bounce_2s_ease-in-out_infinite]"
                style={{ imageRendering: 'pixelated' }}
              />
              <img 
                src={slimeSprite} 
                alt="Slime Enemy" 
                className="absolute bottom-12 left-12 w-16 h-16 object-contain pixelated"
                style={{ imageRendering: 'pixelated' }}
              />
              <img 
                src={portalSprite} 
                alt="Goal Portal" 
                className="absolute top-24 left-8 w-24 h-24 object-contain pixelated animate-pulse"
                style={{ imageRendering: 'pixelated' }}
              />
            </div>
          </div>

          {/* Content Section */}
          <div className="flex-1 text-left space-y-6">
            <h1 className="text-7xl font-bold text-primary leading-tight">
              Sky Explorer
            </h1>
            
            <p className="text-xl text-foreground/80">
              Collect Vibe Coins and reach the portal
            </p>
            
            <div className="space-y-4 pt-2">
              <button 
                onClick={handleStart} 
                className="game-button text-xl px-10 py-3 hover:scale-105 transition-transform">
                Start Game
              </button>
              
              <div className="text-foreground/70 text-sm bg-card/60 rounded-lg px-4 py-2 inline-block">
                <p className="font-medium">Arrow Keys • Space to Jump</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-game-sky-start to-game-sky-end overflow-hidden">
      {/* Lives Display */}
      <div className="absolute top-4 left-4 z-10 bg-card/80 backdrop-blur-sm rounded-2xl px-6 py-3" style={{ boxShadow: '0 4px 20px hsl(var(--primary) / 0.15)' }}>
        <div className="flex items-center gap-3">
          <div className="flex gap-1">
            {[...Array(3)].map((_, i) => (
              <span key={i} className="text-3xl" style={{ 
                filter: i < lives ? 'none' : 'grayscale(100%) opacity(0.3)',
                transition: 'filter 0.3s ease'
              }}>
                ❤️
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Score Display */}
      <div className="absolute top-4 left-48 z-10 bg-card/80 backdrop-blur-sm rounded-2xl px-6 py-3" style={{ boxShadow: '0 4px 20px hsl(var(--primary) / 0.15)' }}>
        <div className="flex items-center gap-3">
          <span className="text-3xl">😊</span>
          <div>
            <p className="text-sm text-muted-foreground">Vibe Coins</p>
            <p className="text-2xl font-bold text-accent">{score}</p>
          </div>
        </div>
      </div>

      {/* Controls Hint */}
      <div className="absolute top-4 right-4 z-10 bg-card/80 backdrop-blur-sm rounded-2xl px-6 py-3" style={{ boxShadow: '0 4px 20px hsl(var(--primary) / 0.15)' }}>
        <p className="text-sm text-muted-foreground">← → Space</p>
      </div>

      {/* Canvas */}
      <canvas
        ref={canvasRef}
        width={1200}
        height={600}
        className="border-4 border-border rounded-2xl shadow-2xl max-w-full h-auto"
        style={{ 
          touchAction: 'none',
          maxHeight: isMobile ? '50vh' : 'auto'
        }}
      />

      {/* Mobile Touch Controls */}
      {isMobile && (
        <div className="absolute bottom-8 left-0 right-0 z-10 flex justify-between px-8">
          <div className="flex gap-4">
            <button
              onTouchStart={() => gameEngineRef.current?.setTouchControl('left', true)}
              onTouchEnd={() => gameEngineRef.current?.setTouchControl('left', false)}
              className="w-20 h-20 rounded-full bg-primary/80 backdrop-blur-sm text-4xl flex items-center justify-center active:scale-95 transition-transform"
              style={{ boxShadow: '0 4px 20px hsl(var(--primary) / 0.4)' }}
            >
              ←
            </button>
            <button
              onTouchStart={() => gameEngineRef.current?.setTouchControl('right', true)}
              onTouchEnd={() => gameEngineRef.current?.setTouchControl('right', false)}
              className="w-20 h-20 rounded-full bg-primary/80 backdrop-blur-sm text-4xl flex items-center justify-center active:scale-95 transition-transform"
              style={{ boxShadow: '0 4px 20px hsl(var(--primary) / 0.4)' }}
            >
              →
            </button>
          </div>
          <button
            onTouchStart={() => gameEngineRef.current?.setTouchControl('jump', true)}
            onTouchEnd={() => gameEngineRef.current?.setTouchControl('jump', false)}
            className="w-20 h-20 rounded-full bg-accent/80 backdrop-blur-sm text-3xl font-bold flex items-center justify-center active:scale-95 transition-transform"
            style={{ boxShadow: '0 4px 20px hsl(var(--accent) / 0.4)' }}
          >
            ↑
          </button>
        </div>
      )}

      {/* Game Over Screen */}
      {isGameOver && (
        <div className="absolute inset-0 flex items-center justify-center bg-secondary/80 backdrop-blur-md z-20">
          <div className="text-center space-y-6 bg-card rounded-3xl p-12 animate-[bounce-in_0.6s_ease-out]" style={{ boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }}>
            <div className="text-8xl">💔</div>
            <h2 className="text-5xl font-bold text-destructive">Game Over!</h2>
            <p className="text-2xl text-foreground/80">
              You collected <span className="text-accent font-bold">{score}</span> Vibe Coins!
            </p>
            <button onClick={handleRestart} className="game-button text-xl">
              Try Again
            </button>
          </div>
        </div>
      )}

      {/* Win Screen */}
      {isGameWon && (
        <div className="absolute inset-0 flex items-center justify-center bg-secondary/80 backdrop-blur-md z-20">
        <div className="text-center space-y-6 bg-card rounded-3xl p-12 animate-[bounce-in_0.6s_ease-out]" style={{ boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }}>
          <div className="text-8xl animate-[coin-spin_2s_ease-in-out_infinite]">🎉</div>
          <h2 className="text-5xl font-bold text-primary">Level Complete!</h2>
          <p className="text-2xl text-foreground/80">
            You collected <span className="text-accent font-bold">{score}</span> Vibe Coins!
          </p>
          <button onClick={handleRestart} className="game-button text-xl">
            Play Again
          </button>
        </div>
        </div>
      )}
    </div>
  );
};
