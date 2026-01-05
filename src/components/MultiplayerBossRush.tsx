import { useEffect, useRef, useState, useCallback } from 'react';
import { MultiplayerBossRushEngine } from '@/lib/multiplayerBossRushEngine';
import { Character } from '@/hooks/useCharacters';
import landingBackground from '@/assets/landing-background.png';
import goopySprite from '@/assets/goopy-le-grande.png';
import projectileSprite from '@/assets/projectile.png';

interface MultiplayerBossRushProps {
  player1Character: Character;
  player2Character: Character;
  onBack: () => void;
}

export const MultiplayerBossRush = ({ player1Character, player2Character, onBack }: MultiplayerBossRushProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<MultiplayerBossRushEngine | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [isStarted, setIsStarted] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [isVictory, setIsVictory] = useState(false);
  const [score, setScore] = useState(0);
  const [player1Lives, setPlayer1Lives] = useState(3);
  const [player2Lives, setPlayer2Lives] = useState(3);
  const [bossHealth, setBossHealth] = useState({ current: 300, max: 300 });

  useEffect(() => {
    if (!canvasRef.current) return;

    const engine = new MultiplayerBossRushEngine(canvasRef.current, {
      onScoreUpdate: setScore,
      onPlayerHit: (player, lives) => {
        if (player === 1) setPlayer1Lives(lives);
        else setPlayer2Lives(lives);
      },
      onGameOver: () => setIsGameOver(true),
      onVictory: () => setIsVictory(true),
      onBossHealthUpdate: (current, max) => setBossHealth({ current, max }),
    });

    engineRef.current = engine;

    const loadAssets = async () => {
      try {
        await Promise.all([
          engine.loadImage(player1Character.image_url, 'player1'),
          engine.loadImage(player2Character.image_url, 'player2'),
          engine.loadImage(goopySprite, 'goopy'),
          engine.loadImage(projectileSprite, 'projectile'),
        ]);
        await engine.init();
        setIsReady(true);
      } catch (error) {
        console.error('Failed to load assets:', error);
        await engine.init();
        setIsReady(true);
      }
    };

    loadAssets();

    return () => engine.stop();
  }, [player1Character, player2Character]);

  const handleStart = useCallback(() => {
    setIsStarted(true);
    setIsGameOver(false);
    setIsVictory(false);
    engineRef.current?.start();
  }, []);

  const handleRestart = useCallback(() => {
    setIsGameOver(false);
    setIsVictory(false);
    setPlayer1Lives(3);
    setPlayer2Lives(3);
    setScore(0);
    engineRef.current?.restart();
  }, []);

  const handleGoBack = useCallback(() => {
    engineRef.current?.stop();
    onBack();
  }, [onBack]);

  const showMenu = !isStarted || isGameOver || isVictory;

  return (
    <div className="fixed inset-0 bg-black flex items-center justify-center">
      <canvas 
        ref={canvasRef} 
        width={900} 
        height={550} 
        className="border-4 border-blue-500 rounded-lg"
      />
      
      {showMenu && (
        <div 
          className="absolute inset-0 flex items-center justify-center"
          style={{ 
            backgroundImage: `url(${landingBackground})`, 
            backgroundSize: 'cover',
            backgroundPosition: 'center'
          }}
        >
          <div className="bg-black/80 backdrop-blur-xl rounded-3xl p-8 text-center space-y-6 max-w-lg">
            {isGameOver && (
              <>
                <h1 className="text-5xl font-bold text-red-500">GAME OVER</h1>
                <p className="text-2xl text-white">Score: {score}</p>
                <p className="text-lg text-white/70">Goopy Le Grande wins!</p>
              </>
            )}
            {isVictory && (
              <>
                <h1 className="text-5xl font-bold text-yellow-400">VICTORY!</h1>
                <p className="text-2xl text-white">Goopy Le Grande defeated!</p>
                <p className="text-xl text-white">Final Score: {score}</p>
              </>
            )}
            {!isGameOver && !isVictory && (
              <>
                <h1 className="text-5xl font-bold text-blue-400">🫧 GOOPY LE GRANDE 🫧</h1>
                <p className="text-lg text-white/80">Co-op Boss Fight!</p>
                <div className="grid grid-cols-2 gap-4 text-left text-white/70 text-sm">
                  <div className="bg-yellow-500/20 rounded-xl p-3">
                    <p className="text-yellow-400 font-bold mb-2">Player 1</p>
                    <p>🎮 WASD to move</p>
                    <p>⬆️ W to jump</p>
                    <p>⬇️ S to duck</p>
                    <p>💥 Space to shoot</p>
                  </div>
                  <div className="bg-cyan-500/20 rounded-xl p-3">
                    <p className="text-cyan-400 font-bold mb-2">Player 2</p>
                    <p>🎮 Arrow keys to move</p>
                    <p>⬆️ Up to jump</p>
                    <p>⬇️ Down to duck</p>
                    <p>💥 Enter to shoot</p>
                  </div>
                </div>
                <p className="text-sm text-white/60 mt-2">💡 Duck to dodge Goopy's fist punch!</p>
              </>
            )}
            <div className="flex gap-4 justify-center">
              <button 
                onClick={isGameOver || isVictory ? handleRestart : handleStart} 
                disabled={!isReady}
                className="px-8 py-4 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-600 text-white font-bold rounded-xl text-xl transition-colors"
              >
                {!isReady ? 'Loading...' : (isGameOver || isVictory ? 'Try Again' : 'START')}
              </button>
              <button 
                onClick={handleGoBack} 
                className="px-8 py-4 bg-gray-600 hover:bg-gray-500 text-white font-bold rounded-xl text-xl transition-colors"
              >
                Back
              </button>
            </div>
          </div>
        </div>
      )}
      
      {!showMenu && (
        <div className="absolute top-4 right-4 flex gap-2">
          <button 
            onClick={handleRestart} 
            className="bg-card/80 backdrop-blur-sm rounded-xl px-4 py-2 hover:bg-card transition-colors" 
            title="Restart"
          >
            🔄
          </button>
          <button 
            onClick={handleGoBack} 
            className="bg-card/80 backdrop-blur-sm rounded-xl px-4 py-2 hover:bg-card transition-colors" 
            title="Back"
          >
            🏠
          </button>
        </div>
      )}
    </div>
  );
};
