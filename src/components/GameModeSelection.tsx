import landingBackground from '@/assets/landing-background.png';

export type GameMode = 'classic' | 'zombie' | 'candy-run' | 'boss-rush' | 'multiplayer-fighter' | 'multiplayer-boss-rush' | 'cagney-boss-rush';

interface GameModeSelectionProps {
  onSelectMode: (mode: GameMode) => void;
  onBack: () => void;
}

export const GameModeSelection = ({ onSelectMode, onBack }: GameModeSelectionProps) => {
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
        <div className="text-center space-y-8 bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-8 md:p-12 shadow-2xl max-w-2xl">
          <div className="space-y-4">
            <h1 className="text-5xl md:text-7xl font-bold text-white drop-shadow-2xl">
              Choose Game Mode
            </h1>
            <p className="text-lg md:text-xl text-white/90 max-w-md mx-auto drop-shadow-lg">
              Select your adventure style!
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <button 
              onClick={() => onSelectMode('classic')}
              className="game-button text-xl px-8 py-12 hover:scale-105 transition-all shadow-lg bg-gradient-to-r from-green-500 to-blue-500 flex flex-col items-center gap-4">
              <span className="text-6xl">👮</span>
              <div>
                <p className="text-2xl font-bold">Classic Mode</p>
                <p className="text-sm text-white/80 mt-2">Fight the Vibe Police</p>
              </div>
            </button>
            
            <button 
              onClick={() => onSelectMode('zombie')}
              className="game-button text-xl px-8 py-12 hover:scale-105 transition-all shadow-lg bg-gradient-to-r from-purple-600 to-red-600 flex flex-col items-center gap-4">
              <span className="text-6xl">🧟</span>
              <div>
                <p className="text-2xl font-bold">Zombie Mode</p>
                <p className="text-sm text-white/80 mt-2">Survive the undead</p>
              </div>
            </button>

            <button 
              onClick={() => onSelectMode('candy-run')}
              className="game-button text-xl px-8 py-12 hover:scale-105 transition-all shadow-lg bg-gradient-to-r from-pink-500 to-purple-500 flex flex-col items-center gap-4">
              <span className="text-6xl">🍬</span>
              <div>
                <p className="text-2xl font-bold">Candy Run</p>
                <p className="text-sm text-white/80 mt-2">Escape spooky skeletons</p>
              </div>
            </button>

            <button 
              onClick={() => onSelectMode('boss-rush')}
              className="game-button text-xl px-8 py-12 hover:scale-105 transition-all shadow-lg bg-gradient-to-r from-orange-500 to-red-600 flex flex-col items-center gap-4">
              <span className="text-6xl">🥕</span>
              <div>
                <p className="text-2xl font-bold">Boss Rush</p>
                <p className="text-sm text-white/80 mt-2">Defeat the Root Pack!</p>
              </div>
            </button>

            <button 
              onClick={() => onSelectMode('multiplayer-fighter')}
              className="game-button text-xl px-8 py-12 hover:scale-105 transition-all shadow-lg bg-gradient-to-r from-cyan-500 to-orange-500 flex flex-col items-center gap-4">
              <span className="text-6xl">⚔️</span>
              <div>
                <p className="text-2xl font-bold">2P Fighter</p>
                <p className="text-sm text-white/80 mt-2">Local multiplayer battle!</p>
              </div>
            </button>

            <button 
              onClick={() => onSelectMode('multiplayer-boss-rush')}
              className="game-button text-xl px-8 py-12 hover:scale-105 transition-all shadow-lg bg-gradient-to-r from-blue-500 to-cyan-400 flex flex-col items-center gap-4">
              <span className="text-6xl">🫧</span>
              <div>
                <p className="text-2xl font-bold">Co-op Goopy</p>
                <p className="text-sm text-white/80 mt-2">Team up vs Goopy Le Grande!</p>
              </div>
            </button>

            <button 
              onClick={() => onSelectMode('cagney-boss-rush')}
              className="game-button text-xl px-8 py-12 hover:scale-105 transition-all shadow-lg bg-gradient-to-r from-pink-500 to-red-400 flex flex-col items-center gap-4">
              <span className="text-6xl">🌸</span>
              <div>
                <p className="text-2xl font-bold">Co-op Cagney</p>
                <p className="text-sm text-white/80 mt-2">Team up vs Cagney Carnation!</p>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
