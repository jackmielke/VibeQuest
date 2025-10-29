-- Create characters table
CREATE TABLE public.characters (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  image_url TEXT NOT NULL,
  is_default BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.characters ENABLE ROW LEVEL SECURITY;

-- Create policy to allow everyone to read characters
CREATE POLICY "Characters are viewable by everyone" 
ON public.characters 
FOR SELECT 
USING (true);

-- Insert default characters
INSERT INTO public.characters (name, image_url, is_default) VALUES
  ('Sky Explorer', '/src/assets/robot-player.png', true),
  ('Vibe Guardian', '/src/assets/robot-mascot.png', false);