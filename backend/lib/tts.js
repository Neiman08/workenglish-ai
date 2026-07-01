// ================================================================
// Text-to-Speech provider abstraction
// ElevenLabs (higher quality, used when ELEVENLABS_API_KEY is set)
// falls back to OpenAI tts-1 on missing key or request failure.
// ================================================================

// Maps our existing OpenAI voice names (already used throughout CHARACTERS
// in frontend/src/lib/voice.js) to an ElevenLabs voice_id, so no caller
// needs to change when the provider switches.
const ELEVENLABS_VOICE_MAP = {
  alloy:   'SAz9YHcvj6GT2YYXdXww', // River — neutral, american
  echo:    'pNInz6obpgDQGcFmaJgB', // Adam — male, american
  fable:   'JBFqnCBsd6RMkjVDRZzb', // George — male, british
  onyx:    'CwhRBWXzGAHq8TQ4Fs17', // Roger — male, american
  nova:    'hpp4J3VqNfWAUOO0d1Us', // Bella — female, american
  shimmer: 'EXAVITQu4vr4xnSDxMaL', // Sarah — female, american
};

const OPENAI_VOICES = ['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer'];

async function synthesizeElevenLabs({ text, voice, speed }) {
  const voiceId = ELEVENLABS_VOICE_MAP[voice] || ELEVENLABS_VOICE_MAP.nova;

  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
    method: 'POST',
    headers: {
      'xi-api-key': process.env.ELEVENLABS_API_KEY,
      'Content-Type': 'application/json',
      'Accept': 'audio/mpeg',
    },
    body: JSON.stringify({
      text,
      model_id: 'eleven_turbo_v2_5',
      voice_settings: {
        stability: 0.5,
        similarity_boost: 0.75,
        speed: Math.max(0.7, Math.min(1.2, speed)),
      },
    }),
  });

  if (!res.ok) throw new Error(`ElevenLabs TTS ${res.status}: ${await res.text().catch(() => '')}`);
  return Buffer.from(await res.arrayBuffer());
}

async function synthesizeOpenAI(openaiClient, { text, voice, speed }) {
  const mp3 = await openaiClient.audio.speech.create({
    model: 'tts-1',
    voice: OPENAI_VOICES.includes(voice) ? voice : 'nova',
    input: text,
    speed: Math.max(0.25, Math.min(4.0, speed)),
  });
  return Buffer.from(await mp3.arrayBuffer());
}

// Returns an MP3 Buffer. Prefers ElevenLabs when configured; falls back
// to OpenAI on any ElevenLabs error (missing key, rate limit, network).
async function synthesizeSpeech(openaiClient, { text, voice, speed }) {
  if (process.env.ELEVENLABS_API_KEY) {
    try {
      return await synthesizeElevenLabs({ text, voice, speed });
    } catch (err) {
      console.warn('[TTS] ElevenLabs failed, falling back to OpenAI:', err.message);
    }
  }
  return synthesizeOpenAI(openaiClient, { text, voice, speed });
}

module.exports = { synthesizeSpeech };
