import { useState } from 'react';
import { CharacterSelection } from '@/components/CharacterSelection';
import { GameModeSelection, GameMode } from '@/components/GameModeSelection';
import { Game } from '@/components/Game';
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

  return (
    <Game 
      selectedCharacter={selectedCharacter} 
      gameMode={selectedMode}
      onChangeCharacter={() => {
        setSelectedCharacter(null);
        setSelectedMode(null);
      }}
    />
  );
};

export default Index;
