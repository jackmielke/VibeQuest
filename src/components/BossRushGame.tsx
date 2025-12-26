import { useEffect, useRef, useState } from 'react';
import { BossRushEngine, PLANT_BOSSES } from '@/lib/bossRushEngine';
import { Character } from '@/hooks/useCharacters';
import landingBackground from '@/assets/landing-background.png';
import bossPotatoSprite from '@/assets/boss-potato.png';
import bossOnionSprite from '@/assets/boss-onion.png';
import bossCarrotSprite from '@/assets/boss-carrot.png';
import projectileSprite from '@/assets/projectile.png';

interface BossRushGameProps {
  selectedCharacter: Character;
  onBack: () => void;
  onChangeCharacter?: () => void;
  onChangeMode?: () => void;
}

export const BossRushGame = ({ selectedCharacter, onBack, onChangeCharacter, onChangeMode }: BossRushGameProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<BossRushEngine | null>(null);
  const [isStarted, setIsStarted] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [isVictory, setIsVictory] = useState(false);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [bossHealth, setBossHealth] = useState({ current: 100, max: 100 });
  const [currentBoss, setCurrentBoss] = useState(0);

  useEffect(() => {
    if (!canvasRef.current) return;

    const engine = new BossRushEngine(canvasRef.current, {
      onScoreUpdate: setScore,
      onBossDefeated: (bossIndex) => {
        setCurrentBoss(bossIndex + 1);
      },
      onPlayerHit: setLives,
      onGameOver: () => setIsGameOver(true),
      onAllBossesDefeated: () => setIsVictory(true),
      onBossHealthUpdate: (current, max) => setBossHealth({ current, max }),
    });

    engineRef.current = engine;

    // Load assets
    const loadAssets = async () => {
      await Promise.all([
        engine.loadImage(selectedCharacter.image_url, 'player'),
        engine.loadImage(bossPotatoSprite, 'bossPotato'),
        engine.loadImage(bossOnionSprite, 'bossOnion'),
        engine.loadImage(bossCarrotSprite, 'bossCarrot'),
        engine.loadImage(projectileSprite, 'projectile'),
      ]);
      await engine.init(0);
    };

    loadAssets();

    return () => engine.stop();
  }, [selectedCharacter]);

  const handleStart = () => {
    setIsStarted(true);
    setIsGameOver(false);
    setIsVictory(false);
    engineRef.current?.start();
  };

  const handleRestart = () => {
    setIsGameOver(false);
    setIsVictory(false);
    setLives(3);
    setScore(0);
    setCurrentBoss(0);
    engineRef.current?.restart();
  };

  if (!isStarted || isGameOver || isVictory) {
    return (
      <div className="fixed inset-0 flex items-center justify-center" style={{ backgroundImage: `url(${landingBackground})`, backgroundSize: 'cover' }}>
        <div className="bg-black/80 backdrop-blur-xl rounded-3xl p-8 text-center space-y-6 max-w-lg">
          {isGameOver && (
            <>
              <h1 className="text-5xl font-bold text-red-500">GAME OVER</h1>
              <p className="text-2xl text-white">Score: {score}</p>
            </>
          )}
          {isVictory && (
            <>
              <h1 className="text-5xl font-bold text-yellow-400">VICTORY!</h1>
              <p className="text-2xl text-white">All bosses defeated!</p>
              <p className="text-xl text-white">Final Score: {score}</p>
            </>
          )}
          {!isGameOver && !isVictory && (
            <>
              <h1 className="text-5xl font-bold text-white">🥕 BOSS RUSH 🥔</h1>
              <p className="text-lg text-white/80">Defeat the Root Pack!</p>
              <div className="text-left text-white/70 text-sm space-y-1">
                <p>🎮 Arrow keys to move</p>
                <p>⬆️ Space/Up to jump</p>
                <p>💥 X/Z/Ctrl to shoot</p>
              </div>
            </>
          )}
          <div className="flex gap-4 justify-center">
            <button onClick={isGameOver || isVictory ? handleRestart : handleStart} className="px-8 py-4 bg-green-600 hover:bg-green-500 text-white font-bold rounded-xl text-xl">
              {isGameOver || isVictory ? 'Try Again' : 'START'}
            </button>
            <button onClick={onBack} className="px-8 py-4 bg-gray-600 hover:bg-gray-500 text-white font-bold rounded-xl text-xl">
              Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black flex items-center justify-center">
      <canvas ref={canvasRef} width={900} height={550} className="border-4 border-purple-500 rounded-lg" />
      <div className="absolute top-4 right-4 flex gap-2">
        {onChangeCharacter && (
          <button onClick={onChangeCharacter} className="bg-card/80 backdrop-blur-sm rounded-xl px-4 py-2" title="Change Character">🎮</button>
        )}
        {onChangeMode && (
          <button onClick={onChangeMode} className="bg-card/80 backdrop-blur-sm rounded-xl px-4 py-2" title="Change Mode">🎯</button>
        )}
        <button onClick={handleRestart} className="bg-card/80 backdrop-blur-sm rounded-xl px-4 py-2" title="Restart">🔄</button>
        <button onClick={onBack} className="bg-card/80 backdrop-blur-sm rounded-xl px-4 py-2" title="Back">🏠</button>
      </div>
    </div>
  );
};
