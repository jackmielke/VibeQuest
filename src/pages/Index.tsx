import { useState } from 'react';
import { CharacterSelection } from '@/components/CharacterSelection';
import { GameModeSelection, GameMode } from '@/components/GameModeSelection';
import { Game } from '@/components/Game';
import { BossRushGame } from '@/components/BossRushGame';
import { Character } from '@/hooks/useCharacters';

const Index = () => {
  const [selectedCharacter, setSelectedCharacter] = useState<Character | null>(null);
  const [selectedMode, setSelectedMode] = useState<GameMode | null>(null);

  if (!selectedCharacter) {
    return <CharacterSelection onSelectCharacter={setSelectedCharacter} />;
  }

  if (!selectedMode) {
    return (
      <GameModeSelection 
        onSelectMode={setSelectedMode} 
        onBack={() => setSelectedCharacter(null)}
      />
    );
  }

  // Boss Rush mode uses its own dedicated game component
  if (selectedMode === 'boss-rush') {
    return (
      <BossRushGame
        selectedCharacter={selectedCharacter}
        onBack={() => {
          setSelectedCharacter(null);
          setSelectedMode(null);
        }}
        onChangeCharacter={() => setSelectedCharacter(null)}
        onChangeMode={() => setSelectedMode(null)}
      />
    );
  }

  return (
    <Game 
      selectedCharacter={selectedCharacter} 
      gameMode={selectedMode}
      onChangeCharacter={() => setSelectedCharacter(null)}
      onChangeMode={() => setSelectedMode(null)}
    />
  );
};

export default Index;
