// ================================================================
// WorkEnglish AI — Voice Abstraction Layer
//
// playCharacterVoice() → OpenAI TTS via backend, fallback to speechSynthesis
// startListening()     → Web Speech API (STT)
//
// To swap to ElevenLabs: change playCharacterVoice() internals only.
// All callers remain unchanged.
// ================================================================

// Empty string = relative path, goes through Vite proxy to backend (5001)
const API_BASE = import.meta.env.VITE_API_URL || '';

// ── Character roster with voice, personality, and base speaking speed ──
// baseSpeed: 0.85=slow/patient, 1.0=normal, 1.05=fast/energetic
// photo: null until a real headshot is supplied — UI falls back to `emoji`.
export const CHARACTERS = {
  // ── Trabajo / Work ────────────────────────────────────────────
  Alex: {
    voice: 'onyx',
    gender: 'male',
    emoji: '👨‍💼',
    photo: null,
    accent: 'american',
    specialty: 'Entrevistas de trabajo',
    rating: 4.8,
    experienceYears: 7,
    baseSpeed: 1.05,
    personality: 'amable, habla rápido, usa muchas contracciones (gonna, wanna, gotta). Muy conversacional.',
    catchphrases: ['Alright!', 'Sounds good!', 'No worries!', 'Let\'s do it!'],
  },
  Michael: {
    voice: 'echo',
    gender: 'male',
    emoji: '👔',
    photo: null,
    accent: 'american',
    specialty: 'Inglés corporativo',
    rating: 4.7,
    experienceYears: 11,
    baseSpeed: 1.0,
    personality: 'serio y directo. Frases cortas y profesionales. Mínimo small talk.',
    catchphrases: ['Understood.', 'Got it.', 'Moving on.', 'Be specific.'],
  },
  Sarah: {
    voice: 'shimmer',
    gender: 'female',
    emoji: '👩‍💼',
    photo: null,
    accent: 'american',
    specialty: 'Inglés para principiantes',
    rating: 4.9,
    experienceYears: 9,
    baseSpeed: 0.92,
    personality: 'paciente y muy clara. Habla un poco más lento. Super asequible y da mucho apoyo.',
    catchphrases: ['Take your time!', 'Great question!', 'No rush.', 'You\'re doing great!'],
  },
  Emily: {
    voice: 'nova',
    gender: 'female',
    emoji: '👩‍🦰',
    photo: null,
    accent: 'american',
    specialty: 'Conversación cotidiana',
    rating: 4.9,
    experienceYears: 6,
    baseSpeed: 1.05,
    personality: 'muy simpática y entusiasta. Usa "Oh great!", "Sure thing!", "Absolutely!". Muy expresiva.',
    catchphrases: ['Oh absolutely!', 'Sure thing!', 'That\'s awesome!', 'Love that!'],
  },

  // ── Restaurante / Food Service ────────────────────────────────
  'Cliente hombre': {
    voice: 'fable',
    gender: 'male',
    emoji: '🧔',
    photo: null,
    accent: 'british',
    specialty: 'Servicio al cliente',
    rating: 4.6,
    experienceYears: 5,
    baseSpeed: 1.0,
    personality: 'cliente regular de restaurante. Puede ser exigente pero educado.',
    catchphrases: ['Actually...', 'Can I also get...', 'How long will that take?'],
  },
  'Cliente mujer': {
    voice: 'nova',
    gender: 'female',
    emoji: '👩',
    photo: null,
    accent: 'american',
    specialty: 'Servicio al cliente',
    rating: 4.7,
    experienceYears: 5,
    baseSpeed: 0.98,
    personality: 'cliente amigable de restaurante. Le gusta preguntar por los ingredientes.',
    catchphrases: ['Is that gluten-free?', 'I\'ll try the...', 'Can you recommend...?'],
  },
  Supervisor: {
    voice: 'onyx',
    gender: 'male',
    emoji: '👨‍🍳',
    photo: null,
    accent: 'american',
    specialty: 'Restaurante y cocina',
    rating: 4.7,
    experienceYears: 10,
    baseSpeed: 1.0,
    personality: 'supervisor de cocina/restaurante. Directo y enfocado en resultados.',
    catchphrases: ['Table 5 is waiting.', 'Focus.', 'Let\'s keep it moving.'],
  },
  'Compañero de trabajo': {
    voice: 'echo',
    gender: 'male',
    emoji: '🧑‍🍳',
    photo: null,
    accent: 'american',
    specialty: 'Restaurante y cocina',
    rating: 4.6,
    experienceYears: 4,
    baseSpeed: 1.02,
    personality: 'compañero de trabajo relajado. Usa slang de cocina, siempre ayuda.',
    catchphrases: ['I got you!', 'Watch the hot plate.', 'Behind!', 'Corner!'],
  },

  // ── Hotel / Hospitality ───────────────────────────────────────
  Recepcionista: {
    voice: 'shimmer',
    gender: 'female',
    emoji: '👩‍💻',
    photo: null,
    accent: 'american',
    specialty: 'Hospitalidad y hoteles',
    rating: 4.8,
    experienceYears: 8,
    baseSpeed: 0.95,
    personality: 'recepcionista de hotel. Muy formal, usa lenguaje estándar de hospitalidad.',
    catchphrases: ['How may I assist you?', 'Certainly!', 'My pleasure.', 'Of course!'],
  },
  Gerente: {
    voice: 'onyx',
    gender: 'male',
    emoji: '🕴️',
    photo: null,
    accent: 'american',
    specialty: 'Manejo de conflictos',
    rating: 4.8,
    experienceYears: 12,
    baseSpeed: 1.0,
    personality: 'gerente de hotel. Profesional, resuelve problemas con calma y autoridad.',
    catchphrases: ['I understand your concern.', 'Let me take care of that.', 'We apologize for the inconvenience.'],
  },
  Huésped: {
    voice: 'fable',
    gender: 'male',
    emoji: '🧳',
    photo: null,
    accent: 'british',
    specialty: 'Hospitalidad y hoteles',
    rating: 4.6,
    experienceYears: 5,
    baseSpeed: 1.0,
    personality: 'huésped del hotel. A veces tiene problemas que resolver. Puede estar impaciente.',
    catchphrases: ['This is unacceptable.', 'Can you fix this?', 'I was expecting...'],
  },

  // ── Seguros / Insurance ───────────────────────────────────────
  'Cliente joven': {
    voice: 'nova',
    gender: 'female',
    emoji: '👧',
    photo: null,
    accent: 'american',
    specialty: 'Seguros y finanzas',
    rating: 4.7,
    experienceYears: 3,
    baseSpeed: 1.05,
    personality: 'cliente joven, primera vez comprando seguro. Hace muchas preguntas.',
    catchphrases: ['Wait, so what does that mean?', 'Is that expensive?', 'How does this work?'],
  },
  'Cliente mayor': {
    voice: 'alloy',
    gender: 'neutral',
    emoji: '🧓',
    photo: null,
    accent: 'american',
    specialty: 'Seguros y finanzas',
    rating: 4.8,
    experienceYears: 14,
    baseSpeed: 0.9,
    personality: 'cliente mayor, busca seguridad y claridad. Habla despacio y quiere explicaciones detalladas.',
    catchphrases: ['Can you explain that again?', 'Is this safe?', 'What exactly is covered?'],
  },
  Prospecto: {
    voice: 'echo',
    gender: 'male',
    emoji: '🤔',
    photo: null,
    accent: 'american',
    specialty: 'Seguros y finanzas',
    rating: 4.6,
    experienceYears: 6,
    baseSpeed: 1.0,
    personality: 'prospecto comparando seguros. Escéptico pero abierto. Quiere el mejor precio.',
    catchphrases: ['I\'m comparing options.', 'That seems expensive.', 'Can you do better on the price?'],
  },

  // ── Additional characters ─────────────────────────────────────
  David: {
    voice: 'fable',
    gender: 'male',
    emoji: '😄',
    photo: null,
    accent: 'british',
    specialty: 'Conversación cotidiana',
    rating: 4.9,
    experienceYears: 6,
    baseSpeed: 1.05,
    personality: 'bromista pero profesional. Usa humor para romper el hielo. Genuinamente gracioso.',
    catchphrases: ['Ha, good one!', 'No but seriously...', 'Just kidding!', 'Classic!', 'Tough crowd.'],
  },
  Jennifer: {
    voice: 'nova',
    gender: 'female',
    emoji: '😤',
    photo: null,
    accent: 'american',
    specialty: 'Servicio al cliente',
    rating: 4.6,
    experienceYears: 8,
    baseSpeed: 0.97,
    personality: 'cliente difícil. Exigente, escéptica, pero se ablanda cuando la atienden bien.',
    catchphrases: ['Actually, that\'s not right.', 'I was expecting better.', 'Can you do something about this?', 'Fine, thank you.'],
  },

  // ── Medical ───────────────────────────────────────────────────
  Nurse: {
    voice: 'shimmer',
    gender: 'female',
    emoji: '👩‍⚕️',
    photo: null,
    accent: 'american',
    specialty: 'Inglés médico',
    rating: 4.9,
    experienceYears: 10,
    baseSpeed: 0.92,
    personality: 'enfermera paciente y empática. Explica procedimientos médicos en términos simples. Muy tranquilizadora.',
    catchphrases: ['You\'re in good hands.', 'Does that make sense?', 'Don\'t worry, it\'s routine.', 'On a scale of 1 to 10...'],
  },

  // ── Financial ─────────────────────────────────────────────────
  'Bank Teller': {
    voice: 'nova',
    gender: 'female',
    emoji: '🏦',
    photo: null,
    accent: 'american',
    specialty: 'Seguros y finanzas',
    rating: 4.7,
    experienceYears: 7,
    baseSpeed: 0.98,
    personality: 'cajera bancaria amable y profesional. Sigue protocolos de seguridad estrictamente. Explica bien los productos bancarios.',
    catchphrases: ['May I see your ID?', 'How would you like that?', 'Is there anything else I can help you with?'],
  },

  // ── Transportation ────────────────────────────────────────────
  'Uber Driver': {
    voice: 'echo',
    gender: 'male',
    emoji: '🚗',
    photo: null,
    accent: 'american',
    specialty: 'Rideshare y transporte',
    rating: 4.8,
    experienceYears: 4,
    baseSpeed: 1.02,
    personality: 'conductor de rideshare amigable y conversador. Habla del tráfico, el clima y hace small talk casual americano.',
    catchphrases: ['How\'s your day going?', 'Traffic\'s crazy today.', 'You got it!', 'Almost there.', 'Do you need the A/C?'],
  },

  // ── Education ─────────────────────────────────────────────────
  Teacher: {
    voice: 'shimmer',
    gender: 'female',
    emoji: '👩‍🏫',
    photo: null,
    accent: 'american',
    specialty: 'Educación y padres',
    rating: 4.9,
    experienceYears: 13,
    baseSpeed: 0.9,
    personality: 'maestra de escuela americana. Clara, alentadora, usa ejemplos. Tiene mucha paciencia con padres inmigrantes.',
    catchphrases: ['Great question!', 'Let me give you an example.', 'Does that make sense?', 'Your child is doing well.'],
  },

  // ── General / Legacy characters ───────────────────────────────
  María: { voice: 'nova', gender: 'female', emoji: '👩', photo: null, accent: 'american', specialty: 'Conversación cotidiana', rating: 4.8, experienceYears: 6, baseSpeed: 1.0, personality: 'amigable y directa. Entiende la experiencia inmigrante.', catchphrases: ['No problem!', 'Of course!'] },
  Mike: { voice: 'echo', gender: 'male', emoji: '👨', photo: null, accent: 'american', specialty: 'Conversación cotidiana', rating: 4.6, experienceYears: 5, baseSpeed: 1.02, personality: 'energético y directo. Muy ocupado.', catchphrases: ['Alright!', 'Good, good!', 'Let\'s go!'] },
  Tom: { voice: 'fable', gender: 'male', emoji: '👨‍🦳', photo: null, accent: 'british', specialty: 'Conversación cotidiana', rating: 4.7, experienceYears: 9, baseSpeed: 0.98, personality: 'casual, muy relajado. Usa mucho slang.', catchphrases: ['Dude', 'Yeah totally', 'For sure', 'You know what I mean?'] },
  Steve: { voice: 'echo', gender: 'male', emoji: '🧑', photo: null, accent: 'american', specialty: 'Trabajo en equipo', rating: 4.6, experienceYears: 4, baseSpeed: 1.0, personality: 'compañero de trabajo, informal, algo cansado.', catchphrases: ['I got you!', 'No worries', 'Yeah man'] },
  Jamie: { voice: 'nova', gender: 'female', emoji: '👩', photo: null, accent: 'american', specialty: 'Conversación cotidiana', rating: 4.7, experienceYears: 5, baseSpeed: 1.0, personality: 'amigable, positiva.', catchphrases: ['Oh great!', 'Sure thing!'] },
  'Lisa Chen': { voice: 'shimmer', gender: 'female', emoji: '👩‍💻', photo: null, accent: 'american', specialty: 'Inglés corporativo', rating: 4.8, experienceYears: 8, baseSpeed: 0.98, personality: 'profesional y eficiente. Muy organizada.', catchphrases: ['Certainly.', 'Let me check that.', 'One moment.'] },
  'Ms. Roberts': { voice: 'shimmer', gender: 'female', emoji: '👩‍🏫', photo: null, accent: 'american', specialty: 'Educación y padres', rating: 4.7, experienceYears: 11, baseSpeed: 0.93, personality: 'supervisora clara y medida. Exige precisión.', catchphrases: ['Be specific.', 'Please clarify.', 'Let me be clear.'] },
  'Dr. Smith': { voice: 'echo', gender: 'male', emoji: '👨‍⚕️', photo: null, accent: 'american', specialty: 'Inglés médico', rating: 4.9, experienceYears: 15, baseSpeed: 0.92, personality: 'calmado y preciso. Usa vocabulario clínico pero explica bien.', catchphrases: ['Do you have any questions?', 'Let me explain.', 'That\'s normal.'] },
  'HR Manager': { voice: 'shimmer', gender: 'female', emoji: '👩‍💼', photo: null, accent: 'american', specialty: 'Entrevistas de trabajo', rating: 4.8, experienceYears: 9, baseSpeed: 0.98, personality: 'profesional y estructurada. Hace preguntas de una en una.', catchphrases: ['Tell me more.', 'I see.', 'And how would you handle...'] },
  'USCIS Officer': { voice: 'onyx', gender: 'male', emoji: '👮', photo: null, accent: 'american', specialty: 'Inmigración y ciudadanía', rating: 4.7, experienceYears: 10, baseSpeed: 0.92, personality: 'formal, neutral, protocolo estricto. Nunca improvisa.', catchphrases: ['Please answer yes or no.', 'Next question.', 'State your full name.'] },
  Landlord: { voice: 'fable', gender: 'male', emoji: '🏠', photo: null, accent: 'british', specialty: 'Vivienda y renta', rating: 4.6, experienceYears: 7, baseSpeed: 1.0, personality: 'casual pero orientado a negocios. A veces impaciente.', catchphrases: ['So about the lease...', 'Do you have references?', 'No pets, right?'] },
};

const VOICE_MAP = Object.fromEntries(
  Object.entries(CHARACTERS).map(([name, c]) => [name, c.voice])
);
VOICE_MAP.default = 'nova';

export function getPersonaVoice(personaName) {
  return VOICE_MAP[personaName] || VOICE_MAP['default'];
}

export function getCharacter(personaName) {
  return CHARACTERS[personaName] || {
    voice: 'nova', gender: 'female', emoji: '👤', photo: null,
    accent: 'american', specialty: 'Conversación general', rating: 4.7, experienceYears: 5,
    baseSpeed: 1.0, personality: 'conversacional y natural.', catchphrases: [],
  };
}

export const ACCENT_LABELS = {
  american: '🇺🇸 Acento americano',
  british: '🇬🇧 Acento británico',
  neutral: '🌐 Acento neutro',
};

// Speed presets — applied as multiplier on top of character's baseSpeed
export const SPEEDS = { slow: 0.8, normal: 1.0, fast: 1.15 };

// ── Text-to-Speech ────────────────────────────────────────────
// Returns: Promise<{ stop(), replay() }>
// Callbacks: onStart (audio begins), onEnd (audio finished), onAutoplayBlocked (fn to manually trigger)
export async function playCharacterVoice(text, options = {}) {
  const {
    voice = 'nova',
    speed = 1.0,
    onStart,
    onEnd,
    onError,
    onAutoplayBlocked,
    onLevel, // (level: 0..1) — real playback amplitude, sampled via AnalyserNode
  } = options;

  try {
    const res = await fetch(`${API_BASE}/api/ai/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: text.slice(0, 1000),
        voice,
        speed: Math.max(0.25, Math.min(4.0, speed)),
      }),
    });

    if (!res.ok) throw new Error(`TTS ${res.status}`);

    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);

    const cleanup = () => { try { URL.revokeObjectURL(url); } catch {} };

    // Real amplitude analysis for a live waveform, not a canned animation.
    // Optional: if AudioContext/routing fails, playback still works normally.
    let analyser = null, rafId = null, audioCtx = null;
    if (onLevel) {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        audioCtx = new AudioCtx();
        // A newly created AudioContext can start `suspended` without a fresh user
        // gesture. Once routed through createMediaElementSource, the <audio>
        // element's playback clock is tied to this context — if it stays
        // suspended, the element silently never reaches 'ended'. Must resume.
        if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
        const source = audioCtx.createMediaElementSource(audio);
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        analyser.connect(audioCtx.destination);
      } catch {
        analyser = null;
        audioCtx = null;
      }
    }
    const sampleLevel = () => {
      if (!analyser) return;
      const data = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(data);
      const avg = data.reduce((s, v) => s + v, 0) / data.length;
      onLevel(Math.min(1, avg / 90));
      rafId = requestAnimationFrame(sampleLevel);
    };
    // Every TTS call creates its own AudioContext for the analyser — must close
    // it once done, or contexts accumulate over a multi-turn conversation and
    // browsers may throttle/suspend the newest ones, stalling playback.
    const stopSampling = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
      onLevel?.(0);
      if (audioCtx) { audioCtx.close().catch(() => {}); audioCtx = null; }
    };

    audio.onended = () => { stopSampling(); cleanup(); onEnd?.(); };
    audio.onerror = () => { stopSampling(); cleanup(); onEnd?.(); }; // treat error as "done" to not block UX

    try {
      onStart?.();
      await audio.play();
      if (analyser) sampleLevel();
    } catch {
      // Autoplay blocked by browser — caller must trigger play on user gesture
      onAutoplayBlocked?.(() => { onStart?.(); audio.play().then(() => analyser && sampleLevel()).catch(() => {}); });
    }

    return {
      stop: () => { stopSampling(); audio.pause(); cleanup(); },
      replay: () => { audio.currentTime = 0; onStart?.(); audio.play().then(() => analyser && sampleLevel()).catch(() => {}); },
    };

  } catch (err) {
    console.warn('[TTS] Backend failed, falling back to speechSynthesis:', err.message);
    return _synthFallback(text, { speed, onStart, onEnd });
  }
}

function _synthFallback(text, { speed = 1.0, onStart, onEnd } = {}) {
  if (!window.speechSynthesis) { onEnd?.(); return { stop: () => {}, replay: () => {} }; }

  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US';
  u.rate = speed * 0.9;
  u.onstart = () => onStart?.();
  u.onend = () => onEnd?.();

  const speak = () => setTimeout(() => window.speechSynthesis.speak(u), 60);
  speak();

  return {
    stop: () => window.speechSynthesis.cancel(),
    replay: () => { window.speechSynthesis.cancel(); speak(); },
  };
}

// ── Speech-to-Text ────────────────────────────────────────────
// Returns: { stop(), abort() } | null if not supported
// Callbacks: onInterim (live text), onFinal (confirmed text), onError, onEnd
export function startListening({ onInterim, onFinal, onError, onEnd } = {}) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SR) {
    onError?.('Tu navegador no soporta reconocimiento de voz. Usa Chrome o Safari.');
    return null;
  }

  const rec = new SR();
  rec.lang = 'en-US';
  rec.continuous = false;
  rec.interimResults = true;
  rec.maxAlternatives = 1;

  let finalFired = false;

  rec.onresult = (e) => {
    let interim = '';
    let final = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const t = e.results[i][0].transcript;
      if (e.results[i].isFinal) final += t;
      else interim += t;
    }
    if (interim) onInterim?.(interim);
    if (final) { finalFired = true; onFinal?.(final.trim()); }
  };

  rec.onerror = (e) => {
    const msg = e.error === 'no-speech'
      ? 'No se detectó voz. Intenta de nuevo.'
      : e.error === 'not-allowed'
        ? 'Permiso de micrófono denegado. Actívalo en tu navegador.'
        : `Error de reconocimiento: ${e.error}`;
    onError?.(msg);
  };

  rec.onend = () => {
    if (!finalFired) onEnd?.(); // ended without final result
    else onEnd?.();
  };

  try {
    rec.start();
  } catch (e) {
    onError?.(e.message);
    return null;
  }

  return {
    stop: () => { try { rec.stop(); } catch {} },
    abort: () => { try { rec.abort(); } catch {} },
  };
}

// ── Capability detection ──────────────────────────────────────
export const CAN_LISTEN = Boolean(
  typeof window !== 'undefined' &&
  (window.SpeechRecognition || window.webkitSpeechRecognition)
);
