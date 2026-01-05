import { useEffect, useRef, useState, useCallback } from 'react';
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
  const [isReady, setIsReady] = useState(false);
  const [isStarted, setIsStarted] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [isVictory, setIsVictory] = useState(false);
  const [isBossDefeated, setIsBossDefeated] = useState(false);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [bossHealth, setBossHealth] = useState({ current: 100, max: 100 });
  const [currentBoss, setCurrentBoss] = useState(0);
  const [nextBossIndex, setNextBossIndex] = useState(0);

  useEffect(() => {
    if (!canvasRef.current) return;

    const engine = new BossRushEngine(canvasRef.current, {
      onScoreUpdate: setScore,
      onBossDefeated: (bossIndex, totalBosses) => {
        // Pause the game and show "Next Boss" button
        engine.stop();
        setNextBossIndex(bossIndex + 1);
        setCurrentBoss(bossIndex + 1);
        setIsBossDefeated(true);
      },
      onPlayerHit: setLives,
      onGameOver: () => setIsGameOver(true),
      onAllBossesDefeated: () => setIsVictory(true),
      onBossHealthUpdate: (current, max) => setBossHealth({ current, max }),
    });

    engineRef.current = engine;

    // Load assets
    const loadAssets = async () => {
      try {
        await Promise.all([
          engine.loadImage(selectedCharacter.image_url, 'player'),
          engine.loadImage(bossPotatoSprite, 'bossPotato'),
          engine.loadImage(bossOnionSprite, 'bossOnion'),
          engine.loadImage(bossCarrotSprite, 'bossCarrot'),
          engine.loadImage(projectileSprite, 'projectile'),
        ]);
        await engine.init(0);
        setIsReady(true);
      } catch (error) {
        console.error('Failed to load assets:', error);
        setIsReady(true); // Still allow playing with fallback graphics
      }
    };

    loadAssets();

    return () => engine.stop();
  }, [selectedCharacter]);

  const handleStart = useCallback(() => {
    setIsStarted(true);
    setIsGameOver(false);
    setIsVictory(false);
    setIsBossDefeated(false);
    engineRef.current?.start();
  }, []);

  const handleRestart = useCallback(() => {
    setIsGameOver(false);
    setIsVictory(false);
    setIsBossDefeated(false);
    setLives(3);
    setScore(0);
    setCurrentBoss(0);
    engineRef.current?.restart();
  }, []);

  const handleNextBoss = useCallback(() => {
    setIsBossDefeated(false);
    engineRef.current?.loadNextBoss(nextBossIndex);
    engineRef.current?.start();
  }, [nextBossIndex]);

  const handleGoBack = useCallback(() => {
    engineRef.current?.stop();
    onBack();
  }, [onBack]);

  // Get next boss name
  const getNextBossName = () => {
    if (nextBossIndex < PLANT_BOSSES.length) {
      return PLANT_BOSSES[nextBossIndex].name;
    }
    return '';
  };

  // Get defeated boss name
  const getDefeatedBossName = () => {
    if (nextBossIndex > 0 && nextBossIndex <= PLANT_BOSSES.length) {
      return PLANT_BOSSES[nextBossIndex - 1].name;
    }
    return '';
  };

  // Show menu overlay
  const showMenu = !isStarted || isGameOver || isVictory || isBossDefeated;

  return (
    <div className="fixed inset-0 bg-black flex items-center justify-center">
      {/* Canvas is always rendered */}
      <canvas 
        ref={canvasRef} 
        width={900} 
        height={550} 
        className="border-4 border-purple-500 rounded-lg"
      />
      
      {/* Menu overlay */}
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
              </>
            )}
            {isVictory && (
              <>
                <h1 className="text-5xl font-bold text-yellow-400">🎉 VICTORY! 🎉</h1>
                <p className="text-2xl text-white">All bosses defeated!</p>
                <p className="text-xl text-white">Final Score: {score}</p>
              </>
            )}
            {isBossDefeated && !isVictory && (
              <>
                <h1 className="text-4xl font-bold text-green-400">🎊 BOSS DEFEATED! 🎊</h1>
                <p className="text-xl text-white">{getDefeatedBossName()} has been vanquished!</p>
                <p className="text-lg text-white/80">Score: {score}</p>
                <p className="text-lg text-yellow-300">Next up: {getNextBossName()}</p>
              </>
            )}
            {!isGameOver && !isVictory && !isBossDefeated && (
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
            <div className="flex gap-4 justify-center flex-wrap">
              {isBossDefeated && !isVictory ? (
                <button 
                  onClick={handleNextBoss}
                  className="px-8 py-4 bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-400 hover:to-orange-400 text-white font-bold rounded-xl text-xl transition-all hover:scale-105"
                >
                  Fight {getNextBossName()} →
                </button>
              ) : (
                <button 
                  onClick={isGameOver || isVictory ? handleRestart : handleStart} 
                  disabled={!isReady}
                  className="px-8 py-4 bg-green-600 hover:bg-green-500 disabled:bg-gray-600 text-white font-bold rounded-xl text-xl transition-colors"
                >
                  {!isReady ? 'Loading...' : (isGameOver || isVictory ? 'Try Again' : 'START')}
                </button>
              )}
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
      
      {/* Game UI controls - only show when playing */}
      {!showMenu && (
        <div className="absolute top-4 right-4 flex gap-2">
          {onChangeCharacter && (
            <button 
              onClick={() => { engineRef.current?.stop(); onChangeCharacter(); }} 
              className="bg-card/80 backdrop-blur-sm rounded-xl px-4 py-2 hover:bg-card transition-colors" 
              title="Change Character"
            >
              🎮
            </button>
          )}
          {onChangeMode && (
            <button 
              onClick={() => { engineRef.current?.stop(); onChangeMode(); }} 
              className="bg-card/80 backdrop-blur-sm rounded-xl px-4 py-2 hover:bg-card transition-colors" 
              title="Change Mode"
            >
              🎯
            </button>
          )}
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
