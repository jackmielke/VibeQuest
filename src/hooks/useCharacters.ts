import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface Character {
  id: string;
  name: string;
  image_url: string;
  is_default: boolean;
}

export const useCharacters = () => {
  return useQuery({
    queryKey: ['characters'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('characters')
        .select('*')
        .order('is_default', { ascending: false });
      
      if (error) throw error;
      return data as Character[];
    },
  });
};
