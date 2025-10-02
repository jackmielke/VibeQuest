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
  const [isGameWon, setIsGameWon] = useState(false);
  const [isGameStarted, setIsGameStarted] = useState(false);

  useEffect(() => {
    if (!canvasRef.current || !isGameStarted) return;

    const canvas = canvasRef.current;
    const game = new GameEngine(canvas, {
      onScoreUpdate: setScore,
      onGameWon: () => setIsGameWon(true),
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
    setScore(0);
    if (gameEngineRef.current) {
      gameEngineRef.current.restart();
    }
  };

  const handleStart = () => {
    setIsGameStarted(true);
  };

  if (!isGameStarted) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-gradient-to-b from-game-sky-start to-game-sky-end">
        <div className="text-center space-y-8 animate-[bounce-in_0.6s_ease-out]">
          <h1 className="text-7xl font-bold text-primary drop-shadow-lg" style={{ textShadow: '4px 4px 0 rgba(0,0,0,0.1)' }}>
            Sky Explorer
          </h1>
          <p className="text-2xl text-foreground/80 max-w-md mx-auto px-4">
            Help the robot explorer collect Vibe Coins and reach the magical portal!
          </p>
          <div className="space-y-4">
            <button onClick={handleStart} className="game-button text-xl">
              Start Adventure
            </button>
            <div className="text-foreground/60 space-y-2">
              <p>← → Arrow Keys to Move</p>
              <p>Space or ↑ to Jump</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-game-sky-start to-game-sky-end overflow-hidden">
      {/* Score Display */}
      <div className="absolute top-4 left-4 z-10 bg-card/80 backdrop-blur-sm rounded-2xl px-6 py-3" style={{ boxShadow: '0 4px 20px hsl(var(--primary) / 0.15)' }}>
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
        className="border-4 border-border rounded-2xl shadow-2xl"
      />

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
