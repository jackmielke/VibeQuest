-- Create storage bucket for game audio (music and sfx)
INSERT INTO storage.buckets (id, name, public) 
VALUES ('game-audio', 'game-audio', true)
ON CONFLICT (id) DO NOTHING;

-- Allow public read access
CREATE POLICY "Public read access for game audio"
ON storage.objects
FOR SELECT
USING (bucket_id = 'game-audio');

-- Allow authenticated insert (for edge functions)
CREATE POLICY "Service role insert for game audio"
ON storage.objects
FOR INSERT
WITH CHECK (bucket_id = 'game-audio');