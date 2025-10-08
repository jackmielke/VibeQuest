import { useEffect, useRef, useState } from 'react';
import { GameEngine } from '@/lib/gameEngine';
import robotSprite from '@/assets/robot-player.png';
import coinSprite from '@/assets/vibe-coin.png';
import slimeSprite from '@/assets/slime-enemy.png';
import portalSprite from '@/assets/goal-portal.png';
import skyBackground from '@/assets/sky-background.png';
import landingBackground from '@/assets/landing-background.png';

export const Game = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameEngineRef = useRef<GameEngine | null>(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [isLevelComplete, setIsLevelComplete] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [isGameStarted, setIsGameStarted] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [currentLevel, setCurrentLevel] = useState(0);
  const [totalLevels, setTotalLevels] = useState(1);
  const startTimeRef = useRef<number | null>(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [finalTime, setFinalTime] = useState(0);
  const [playerName, setPlayerName] = useState('');
  const [showNameInput, setShowNameInput] = useState(false);
  const [leaderboard, setLeaderboard] = useState<Array<{name: string, time: number, score: number, date: string}>>([]);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768 || 'ontouchstart' in window);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    const loadLeaderboard = () => {
      const stored = JSON.parse(localStorage.getItem('leaderboard') || '[]');
      setLeaderboard(stored);
    };
    loadLeaderboard();
    window.addEventListener('storage', loadLeaderboard);
    return () => window.removeEventListener('storage', loadLeaderboard);
  }, []);

  useEffect(() => {
    if (!canvasRef.current || currentLevel < 0) return;

    const canvas = canvasRef.current;
    const game = new GameEngine(canvas, {
      onScoreUpdate: setScore,
      onLifeLost: setLives,
      onGameOver: () => setIsGameOver(true),
      onLevelComplete: () => {
        if (startTimeRef.current) {
          const completionTime = Math.floor((Date.now() - startTimeRef.current) / 1000);
          setFinalTime(completionTime);
        }
        setIsLevelComplete(true);
      },
    });

    // Load all sprites
    Promise.all([
      game.loadImage(robotSprite, 'player'),
      game.loadImage(coinSprite, 'coin'),
      game.loadImage(slimeSprite, 'slime'),
      game.loadImage(portalSprite, 'portal'),
      game.loadImage(skyBackground, 'background'),
    ]).then(() => {
      setTotalLevels(game.getTotalLevels());
      game.startLevel(currentLevel);
      startTimeRef.current = Date.now();
    });

    gameEngineRef.current = game;

    return () => {
      game.stop();
    };
  }, [currentLevel]);

  // Timer effect
  useEffect(() => {
    if (!startTimeRef.current || isLevelComplete || isGameOver) return;

    const interval = setInterval(() => {
      setElapsedTime(Math.floor((Date.now() - startTimeRef.current!) / 1000));
    }, 100);

    return () => clearInterval(interval);
  }, [isLevelComplete, isGameOver, currentLevel]);

  const handleRestart = () => {
    setIsLevelComplete(false);
    setIsGameOver(false);
    setScore(0);
    setLives(3);
    setElapsedTime(0);
    setFinalTime(0);
    startTimeRef.current = Date.now();
    setShowNameInput(false);
    setPlayerName('');
    if (gameEngineRef.current) {
      gameEngineRef.current.restart();
    }
  };

  const handleStartLevel = (levelIndex: number) => {
    setIsGameStarted(true);
    setCurrentLevel(levelIndex);
    setScore(0);
    setLives(3);
    setElapsedTime(0);
    setFinalTime(0);
    setIsLevelComplete(false);
    setIsGameOver(false);
  };

  const handleNextLevel = () => {
    const nextLevel = currentLevel + 1;
    if (nextLevel < totalLevels) {
      setCurrentLevel(nextLevel);
      setScore(0);
      setLives(3);
      setElapsedTime(0);
      setFinalTime(0);
      setIsLevelComplete(false);
      setShowNameInput(false);
      setPlayerName('');
    }
  };

  const handleGoHome = () => {
    if (gameEngineRef.current) {
      gameEngineRef.current.stop();
    }
    setIsGameStarted(false);
    setIsLevelComplete(false);
    setIsGameOver(false);
    setScore(0);
    setLives(3);
    setElapsedTime(0);
    setFinalTime(0);
    setCurrentLevel(-1);
    startTimeRef.current = null;
    setShowNameInput(false);
    setPlayerName('');
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSubmitScore = () => {
    if (playerName.trim()) {
      const leaderboardEntry = {
        name: playerName.trim(),
        time: finalTime,
        score: score,
        date: new Date().toISOString(),
      };
      
      const existingLeaderboard = JSON.parse(localStorage.getItem('leaderboard') || '[]');
      existingLeaderboard.push(leaderboardEntry);
      existingLeaderboard.sort((a: any, b: any) => a.time - b.time);
      localStorage.setItem('leaderboard', JSON.stringify(existingLeaderboard.slice(0, 10)));
      setLeaderboard(existingLeaderboard.slice(0, 10));
      setShowNameInput(false);
    }
  };

  if (!isGameStarted) {
    return (
      <div 
        className="fixed inset-0 overflow-y-auto"
        style={{
          backgroundImage: `url(${landingBackground})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat'
        }}
      >
        <div className="min-h-screen flex flex-col items-center justify-center py-12 px-4 relative z-10">
          {/* Hero Section with Glassmorphic Box */}
          <div className="text-center space-y-8 mb-16 bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-8 md:p-12 shadow-2xl">
            <div className="space-y-4">
              <h1 className="text-6xl md:text-8xl font-bold text-white drop-shadow-2xl">
                Sky Explorer
              </h1>
              <p className="text-lg md:text-2xl text-white/90 max-w-md mx-auto drop-shadow-lg">
                Collect Vibe Coins and reach the portal as fast as you can!
              </p>
            </div>
            
            <div className="flex flex-col items-center gap-6">
              <div className="flex flex-col gap-3 w-full max-w-xs">
                {Array.from({ length: totalLevels }, (_, i) => (
                  <button 
                    key={i}
                    onClick={() => handleStartLevel(i)} 
                    className="game-button text-xl md:text-2xl px-8 py-4 hover:scale-105 transition-transform shadow-lg">
                    Level {i + 1}
                  </button>
                ))}
              </div>
              
              <div className="text-white/80 text-sm md:text-base bg-white/10 backdrop-blur-md rounded-xl px-6 md:px-8 py-3 md:py-4 border border-white/20">
                <p className="font-semibold mb-1 text-white">Controls</p>
                <p className="text-xs md:text-sm">Arrow Keys to Move • Space to Jump</p>
              </div>
            </div>
          </div>

          {/* Leaderboard with Glassmorphic Box */}
          {leaderboard.length > 0 && (
            <div className="w-full max-w-md bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-6 md:p-8 shadow-2xl">
              <h3 className="text-2xl md:text-3xl font-bold text-white mb-6 text-center drop-shadow-lg">🏆 Leaderboard</h3>
              <div className="space-y-2">
                {leaderboard.map((entry, index) => (
                  <div key={index} className="flex items-center justify-between bg-white/10 backdrop-blur-md rounded-lg px-4 py-3 hover:bg-white/20 transition-colors border border-white/10">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <span className="text-base md:text-lg font-bold text-white/70 w-8">{index + 1}.</span>
                      <span className="text-sm md:text-base text-white font-medium truncate">{entry.name}</span>
                    </div>
                    <span className="text-base md:text-lg text-white font-bold ml-4 drop-shadow-md">{formatTime(entry.time)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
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

      {/* Level Display */}
      <div className="absolute top-20 left-4 z-10 bg-card/80 backdrop-blur-sm rounded-2xl px-6 py-3" style={{ boxShadow: '0 4px 20px hsl(var(--primary) / 0.15)' }}>
        <div className="flex items-center gap-3">
          <span className="text-3xl">🎮</span>
          <div>
            <p className="text-sm text-muted-foreground">Level</p>
            <p className="text-2xl font-bold text-primary">{currentLevel + 1} / {totalLevels}</p>
          </div>
        </div>
      </div>

      {/* Timer Display */}
      <div className="absolute top-4 right-4 z-10 flex gap-2">
        <div className="bg-card/80 backdrop-blur-sm rounded-2xl px-6 py-3" style={{ boxShadow: '0 4px 20px hsl(var(--primary) / 0.15)' }}>
          <div className="flex items-center gap-3">
            <span className="text-3xl">⏱️</span>
            <div>
              <p className="text-sm text-muted-foreground">Time</p>
              <p className="text-2xl font-bold text-primary">{formatTime(isLevelComplete ? finalTime : elapsedTime)}</p>
            </div>
          </div>
        </div>
        <button
          onClick={handleGoHome}
          className="bg-card/80 backdrop-blur-sm rounded-2xl px-4 hover:bg-card transition-colors flex items-center justify-center"
          style={{ boxShadow: '0 4px 20px hsl(var(--primary) / 0.15)' }}
          title="Back to Home"
        >
          <span className="text-2xl">🏠</span>
        </button>
        <button
          onClick={handleRestart}
          className="bg-card/80 backdrop-blur-sm rounded-2xl px-4 hover:bg-card transition-colors flex items-center justify-center"
          style={{ boxShadow: '0 4px 20px hsl(var(--primary) / 0.15)' }}
          title="Restart Game"
        >
          <span className="text-2xl">🔄</span>
        </button>
      </div>

      {/* Canvas */}
      <canvas
        ref={canvasRef}
        width={1200}
        height={600}
        className="border-4 border-border rounded-2xl shadow-2xl max-w-full h-auto"
        style={{ 
          touchAction: 'none',
          maxHeight: isMobile ? '70vh' : 'auto',
          width: isMobile ? '100%' : 'auto'
        }}
      />

      {/* Mobile Touch Controls */}
      {isMobile && (
        <div className="absolute bottom-4 left-0 right-0 z-10 flex justify-between px-4 select-none">
          <div className="flex gap-4">
            <button
              onTouchStart={() => gameEngineRef.current?.setTouchControl('left', true)}
              onTouchEnd={() => gameEngineRef.current?.setTouchControl('left', false)}
              className="w-20 h-20 rounded-full bg-primary/80 backdrop-blur-sm text-4xl flex items-center justify-center active:scale-95 transition-transform select-none touch-none"
              style={{ boxShadow: '0 4px 20px hsl(var(--primary) / 0.4)', WebkitUserSelect: 'none', WebkitTouchCallout: 'none' }}
            >
              ←
            </button>
            <button
              onTouchStart={() => gameEngineRef.current?.setTouchControl('right', true)}
              onTouchEnd={() => gameEngineRef.current?.setTouchControl('right', false)}
              className="w-20 h-20 rounded-full bg-primary/80 backdrop-blur-sm text-4xl flex items-center justify-center active:scale-95 transition-transform select-none touch-none"
              style={{ boxShadow: '0 4px 20px hsl(var(--primary) / 0.4)', WebkitUserSelect: 'none', WebkitTouchCallout: 'none' }}
            >
              →
            </button>
          </div>
          <button
            onTouchStart={() => gameEngineRef.current?.setTouchControl('jump', true)}
            onTouchEnd={() => gameEngineRef.current?.setTouchControl('jump', false)}
            className="w-20 h-20 rounded-full bg-accent/80 backdrop-blur-sm text-3xl font-bold flex items-center justify-center active:scale-95 transition-transform select-none touch-none"
            style={{ boxShadow: '0 4px 20px hsl(var(--accent) / 0.4)', WebkitUserSelect: 'none', WebkitTouchCallout: 'none' }}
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
              You collected <span className="text-accent font-bold">{score}</span> Vibe Coins - but died.
            </p>
            <button onClick={handleRestart} className="game-button text-xl">
              Try Again
            </button>
          </div>
        </div>
      )}

      {/* Level Complete Screen */}
      {isLevelComplete && (
        <div className="absolute inset-0 flex items-center justify-center bg-secondary/80 backdrop-blur-md z-20">
          <div className="text-center space-y-6 bg-card rounded-3xl p-12 animate-[bounce-in_0.6s_ease-out] max-w-md" style={{ boxShadow: '0 20px 60px rgba(0,0,0,0.3)' }}>
            <div className="text-8xl animate-[coin-spin_2s_ease-in-out_infinite]">🎉</div>
            <h2 className="text-5xl font-bold text-primary">Level {currentLevel + 1} Complete!</h2>
            <div className="space-y-2">
              <p className="text-3xl font-bold text-primary">Time: {formatTime(finalTime)}</p>
              <p className="text-xl text-foreground/80">
                Coins: <span className="text-accent font-bold">{score}</span> / {gameEngineRef.current?.getTotalCoinsInLevel() || 0}
              </p>
            </div>
            
            <div className="space-y-3">
              {currentLevel < totalLevels - 1 ? (
                <>
                  <button 
                    onClick={handleNextLevel}
                    className="game-button text-xl w-full"
                  >
                    Next Level →
                  </button>
                  <button 
                    onClick={handleRestart} 
                    className="game-button text-xl w-full bg-secondary hover:bg-secondary/80"
                  >
                    Retry Level
                  </button>
                </>
              ) : (
                <>
                  <div className="text-2xl font-bold text-accent mb-2">🎊 All Levels Complete! 🎊</div>
                  {!showNameInput ? (
                    <>
                      <button 
                        onClick={() => setShowNameInput(true)} 
                        className="game-button text-xl w-full"
                      >
                        Submit to Leaderboard
                      </button>
                      <button 
                        onClick={handleRestart} 
                        className="game-button text-xl w-full bg-secondary hover:bg-secondary/80"
                      >
                        Retry Level
                      </button>
                    </>
                  ) : (
                    <div className="space-y-4" onKeyDown={(e) => e.stopPropagation()}>
                      <input
                        type="text"
                        value={playerName}
                        onChange={(e) => setPlayerName(e.target.value)}
                        placeholder="Enter your name"
                        className="w-full px-4 py-3 rounded-lg bg-background border-2 border-primary/20 focus:border-primary outline-none text-lg pointer-events-auto"
                        maxLength={20}
                        onKeyDown={(e) => {
                          e.stopPropagation();
                          if (e.key === 'Enter') handleSubmitScore();
                        }}
                        autoFocus
                      />
                      <div className="flex gap-2">
                        <button 
                          onClick={handleSubmitScore}
                          disabled={!playerName.trim()}
                          className="game-button text-xl flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Submit
                        </button>
                        <button 
                          onClick={handleRestart} 
                          className="game-button text-xl flex-1 bg-secondary hover:bg-secondary/80"
                        >
                          Skip
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
              <button 
                onClick={handleGoHome} 
                className="game-button text-lg w-full bg-muted hover:bg-muted/80"
              >
                Back to Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
