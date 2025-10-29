import { useState } from "react";
import { Game } from "@/components/Game";
import { CharacterSelection } from "@/components/CharacterSelection";
import { Character } from "@/hooks/useCharacters";

const Index = () => {
  const [selectedCharacter, setSelectedCharacter] = useState<Character | null>(null);

  if (!selectedCharacter) {
    return <CharacterSelection onSelectCharacter={setSelectedCharacter} />;
  }

  return <Game selectedCharacter={selectedCharacter} onChangeCharacter={() => setSelectedCharacter(null)} />;
};

export default Index;
