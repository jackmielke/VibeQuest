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
      className="min-h-screen w-full overflow-y-auto bg-cover bg-center"
      style={{ backgroundImage: `url(${landingBackground})` }}
    >
      <div className="absolute inset-0 bg-background/80 backdrop-blur-sm pointer-events-none" />
      
      <div className="relative z-10 min-h-screen flex items-center justify-center p-4 py-8 sm:py-12">
        <Card className="w-full max-w-5xl bg-card/95 backdrop-blur-md p-4 sm:p-6 md:p-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4 sm:mb-6">
            <div className="flex-1">
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent mb-2">
                Choose Your Character
              </h1>
              <p className="text-sm sm:text-base text-muted-foreground">
                Select your hero for the adventure
              </p>
            </div>
            <AddCharacterDialog onCharacterAdded={() => refetch()} />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-6 mb-6">
            {characters?.map((character) => (
              <div
                key={character.id}
                onClick={() => handleCharacterClick(character)}
                className={`
                  relative cursor-pointer rounded-xl p-3 sm:p-4 md:p-6 transition-all duration-300
                  ${selectedCharacter?.id === character.id 
                    ? 'bg-primary/20 ring-2 sm:ring-4 ring-primary scale-105' 
                    : 'bg-card hover:bg-accent hover:scale-105'
                  }
                `}
              >
                <div className="aspect-square mb-2 sm:mb-3 md:mb-4 flex items-center justify-center">
                  <img 
                    src={character.image_url} 
                    alt={character.name}
                    className="w-full h-full object-contain"
                  />
                </div>
                <h3 className="text-center font-bold text-sm sm:text-base md:text-lg truncate">
                  {character.name}
                </h3>
                {character.is_default && (
                  <span className="absolute top-1 sm:top-2 right-1 sm:right-2 bg-primary text-primary-foreground text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full">
                    Default
                  </span>
                )}
              </div>
            ))}
          </div>

          <Button
            onClick={handleContinue}
            disabled={!selectedCharacter}
            className="w-full text-base sm:text-lg py-4 sm:py-6"
            size="lg"
          >
            Continue with {selectedCharacter?.name || 'Character'}
          </Button>
        </Card>
      </div>
    </div>
  );
};
