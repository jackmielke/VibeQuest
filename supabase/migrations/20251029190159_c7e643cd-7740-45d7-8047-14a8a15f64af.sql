-- Create storage bucket for character images
INSERT INTO storage.buckets (id, name, public)
VALUES ('character-images', 'character-images', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies (storage.objects already has RLS enabled by default)
CREATE POLICY "Character images are publicly viewable"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'character-images');

CREATE POLICY "Anyone can upload character images"
ON storage.objects
FOR INSERT
TO public
WITH CHECK (bucket_id = 'character-images');

-- Add INSERT policy for characters table so users can add new characters
CREATE POLICY "Anyone can create characters"
ON public.characters
FOR INSERT
TO public
WITH CHECK (true);

-- Update existing characters to use placeholder images temporarily
UPDATE public.characters
SET image_url = 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=400'
WHERE name = 'Sky Explorer';

UPDATE public.characters
SET image_url = 'https://images.unsplash.com/photo-1546776310-eef45dd6d63c?w=400'
WHERE name = 'Vibe Guardian';