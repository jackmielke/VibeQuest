import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const MUSIC_FILE_KEY = "goopy-boss-music.mp3";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const ELEVENLABS_API_KEY = Deno.env.get("ELEVENLABS_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!ELEVENLABS_API_KEY) {
      throw new Error("ELEVENLABS_API_KEY not configured");
    }

    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

    // Check if music already exists in storage
    const { data: existingFile } = await supabase.storage
      .from("game-audio")
      .list("", { search: MUSIC_FILE_KEY });

    if (existingFile && existingFile.length > 0) {
      console.log("Music already exists in storage, returning cached version");
      const { data: publicUrl } = supabase.storage
        .from("game-audio")
        .getPublicUrl(MUSIC_FILE_KEY);
      
      return new Response(
        JSON.stringify({ url: publicUrl.publicUrl, cached: true }),
        {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    // Generate new music
    console.log("Generating new boss music...");
    const prompt = "1930s big band jazz boss fight music, fast tempo ragtime piano, energetic brass section with trumpets and trombones, upbeat swing rhythm, vintage cartoon style like Cuphead, bouncy and playful but intense, loopable battle theme, orchestral hits and drum fills";

    const response = await fetch(
      "https://api.elevenlabs.io/v1/music",
      {
        method: "POST",
        headers: {
          "xi-api-key": ELEVENLABS_API_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: prompt,
          duration_seconds: 60,
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("ElevenLabs API error:", response.status, errorText);
      throw new Error(`ElevenLabs API error: ${response.status}`);
    }

    const audioBuffer = await response.arrayBuffer();
    console.log("Music generated successfully, size:", audioBuffer.byteLength);

    // Upload to storage for caching
    const { error: uploadError } = await supabase.storage
      .from("game-audio")
      .upload(MUSIC_FILE_KEY, audioBuffer, {
        contentType: "audio/mpeg",
        upsert: true,
      });

    if (uploadError) {
      console.error("Failed to cache music:", uploadError);
    } else {
      console.log("Music cached to storage");
    }

    // Return the public URL
    const { data: publicUrl } = supabase.storage
      .from("game-audio")
      .getPublicUrl(MUSIC_FILE_KEY);

    return new Response(
      JSON.stringify({ url: publicUrl.publicUrl, cached: false }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error generating music:", errorMessage);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
});
