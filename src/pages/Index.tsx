import { useState } from 'react';
import { CharacterSelection } from '@/components/CharacterSelection';
import { GameModeSelection, GameMode } from '@/components/GameModeSelection';
import { Game } from '@/components/Game';
import { BossRushGame } from '@/components/BossRushGame';
import { MultiplayerCharacterSelect } from '@/components/MultiplayerCharacterSelect';
import { MultiplayerFighter } from '@/components/MultiplayerFighter';
import { MultiplayerBossRush } from '@/components/MultiplayerBossRush';
import { Character } from '@/hooks/useCharacters';

const Index = () => {
  const [selectedCharacter, setSelectedCharacter] = useState<Character | null>(null);
  const [selectedMode, setSelectedMode] = useState<GameMode | null>(null);
  const [multiplayerPlayers, setMultiplayerPlayers] = useState<{ player1: Character; player2: Character } | null>(null);

  // Multiplayer character selection (for fighter or co-op boss rush)
  if ((selectedMode === 'multiplayer-fighter' || selectedMode === 'multiplayer-boss-rush') && !multiplayerPlayers) {
    return (
      <MultiplayerCharacterSelect
        onStartGame={(player1, player2) => setMultiplayerPlayers({ player1, player2 })}
        onBack={() => {
          setSelectedMode(null);
          setSelectedCharacter(null);
        }}
      />
    );
  }

  // Multiplayer fighter game
  if (selectedMode === 'multiplayer-fighter' && multiplayerPlayers) {
    return (
      <MultiplayerFighter
        player1Character={multiplayerPlayers.player1}
        player2Character={multiplayerPlayers.player2}
        onBack={() => {
          setMultiplayerPlayers(null);
          setSelectedMode(null);
          setSelectedCharacter(null);
        }}
      />
    );
  }

  // Multiplayer boss rush (co-op vs Goopy Le Grande)
  if (selectedMode === 'multiplayer-boss-rush' && multiplayerPlayers) {
    return (
      <MultiplayerBossRush
        player1Character={multiplayerPlayers.player1}
        player2Character={multiplayerPlayers.player2}
        onBack={() => {
          setMultiplayerPlayers(null);
          setSelectedMode(null);
          setSelectedCharacter(null);
        }}
      />
    );
  }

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
