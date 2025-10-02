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
        <div className="text-center space-y-8 animate-[bounce-in_0.6s_ease-out]">
          <h1 className="text-8xl font-bold text-primary" 
              style={{ 
                textShadow: '4px 4px 0 rgba(0,0,0,0.2)'
              }}>
            Sky Explorer
          </h1>
          
          <p className="text-2xl text-foreground/90 max-w-md mx-auto px-4">
            Help the robot explorer collect Vibe Coins<br />and reach the magical portal!
          </p>
          
          <div className="space-y-6 pt-4">
            <button 
              onClick={handleStart} 
              className="game-button text-2xl px-12 py-4 hover:scale-105 transition-transform">
              Start Adventure
            </button>
            
            <div className="text-foreground/70 space-y-2 text-lg bg-card/60 rounded-lg px-8 py-4 inline-block border-2 border-border">
              <p className="font-bold">Controls</p>
              <p>Arrow Keys to Move</p>
              <p>Space to Jump</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-game-sky-start to-game-sky-end overflow-hidden">
      {/* Lives Display */}
      <div className="absolute top-4 left-4 z-10 bg-card/90 rounded-lg px-6 py-3 border-2 border-border">
        <div className="flex items-center gap-3">
          <p className="text-sm font-bold text-muted-foreground">Lives</p>
          <div className="flex gap-2">
            {[...Array(3)].map((_, i) => (
              <div key={i} className={`w-4 h-4 rounded-sm ${i < lives ? 'bg-destructive' : 'bg-muted'}`} />
            ))}
          </div>
        </div>
      </div>

      {/* Score Display */}
      <div className="absolute top-4 left-48 z-10 bg-card/90 rounded-lg px-6 py-3 border-2 border-border">
        <div className="flex items-center gap-3">
          <p className="text-sm font-bold text-muted-foreground">Coins</p>
          <p className="text-2xl font-bold text-accent">{score}</p>
        </div>
      </div>

      {/* Controls Hint */}
      <div className="absolute top-4 right-4 z-10 bg-card/90 rounded-lg px-6 py-3 border-2 border-border">
        <p className="text-sm font-bold text-muted-foreground">← → Space</p>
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
              className="w-20 h-20 rounded-lg bg-primary/90 border-2 border-border text-4xl flex items-center justify-center active:scale-95 transition-transform"
            >
              ←
            </button>
            <button
              onTouchStart={() => gameEngineRef.current?.setTouchControl('right', true)}
              onTouchEnd={() => gameEngineRef.current?.setTouchControl('right', false)}
              className="w-20 h-20 rounded-lg bg-primary/90 border-2 border-border text-4xl flex items-center justify-center active:scale-95 transition-transform"
            >
              →
            </button>
          </div>
          <button
            onTouchStart={() => gameEngineRef.current?.setTouchControl('jump', true)}
            onTouchEnd={() => gameEngineRef.current?.setTouchControl('jump', false)}
            className="w-20 h-20 rounded-lg bg-accent/90 border-2 border-border text-3xl font-bold flex items-center justify-center active:scale-95 transition-transform"
          >
            ↑
          </button>
        </div>
      )}

      {/* Game Over Screen */}
      {isGameOver && (
        <div className="absolute inset-0 flex items-center justify-center bg-secondary/90 z-20">
          <div className="text-center space-y-6 bg-card rounded-lg p-12 border-4 border-destructive animate-[bounce-in_0.6s_ease-out]">
            <h2 className="text-5xl font-bold text-destructive" style={{ textShadow: '3px 3px 0 rgba(0,0,0,0.2)' }}>Game Over!</h2>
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
        <div className="absolute inset-0 flex items-center justify-center bg-secondary/90 z-20">
        <div className="text-center space-y-6 bg-card rounded-lg p-12 border-4 border-primary animate-[bounce-in_0.6s_ease-out]">
          <h2 className="text-5xl font-bold text-primary" style={{ textShadow: '3px 3px 0 rgba(0,0,0,0.2)' }}>Level Complete!</h2>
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
