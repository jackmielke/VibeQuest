import { useState } from 'react';
import { useCharacters, Character } from '@/hooks/useCharacters';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { AddCharacterDialog } from '@/components/AddCharacterDialog';
import landingBackground from '@/assets/landing-background.png';

interface CharacterSelectionProps {
  onSelectCharacter: (character: Character) => void;
}

export const CharacterSelection = ({ onSelectCharacter }: CharacterSelectionProps) => {
  const { data: characters, isLoading, refetch } = useCharacters();
  const [selectedCharacter, setSelectedCharacter] = useState<Character | null>(null);

  const handleCharacterClick = (character: Character) => {
    setSelectedCharacter(character);
  };

  const handleContinue = () => {
    if (selectedCharacter) {
      onSelectCharacter(selectedCharacter);
    }
  };

  if (isLoading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-gradient-to-b from-primary/20 to-background">
        <p className="text-2xl text-foreground">Loading characters...</p>
      </div>
    );
  }

  return (
    <div 
      className="fixed inset-0 flex items-center justify-center bg-cover bg-center"
      style={{ backgroundImage: `url(${landingBackground})` }}
    >
      <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" />
      
      <Card className="relative z-10 p-8 max-w-4xl w-full mx-4 bg-card/95 backdrop-blur-md">
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
            Choose Your Character
          </h1>
          <AddCharacterDialog onCharacterAdded={() => refetch()} />
        </div>
        <p className="text-center text-muted-foreground mb-8">
          Select your hero for the adventure
        </p>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-6 mb-8">
          {characters?.map((character) => (
            <div
              key={character.id}
              onClick={() => handleCharacterClick(character)}
              className={`
                relative cursor-pointer rounded-xl p-6 transition-all duration-300
                ${selectedCharacter?.id === character.id 
                  ? 'bg-primary/20 ring-4 ring-primary scale-105' 
                  : 'bg-card hover:bg-accent hover:scale-105'
                }
              `}
            >
              <div className="aspect-square mb-4 flex items-center justify-center">
                <img 
                  src={character.image_url} 
                  alt={character.name}
                  className="w-full h-full object-contain"
                />
              </div>
              <h3 className="text-center font-bold text-lg">{character.name}</h3>
              {character.is_default && (
                <span className="absolute top-2 right-2 bg-primary text-primary-foreground text-xs px-2 py-1 rounded-full">
                  Default
                </span>
              )}
            </div>
          ))}
        </div>

        <Button
          onClick={handleContinue}
          disabled={!selectedCharacter}
          className="w-full text-lg py-6"
          size="lg"
        >
          Continue with {selectedCharacter?.name || 'Character'}
        </Button>
      </Card>
    </div>
  );
};
