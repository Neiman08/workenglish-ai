const router = require('express').Router();
const OpenAI = require('openai');
const db = require('../db');
const { optionalAuth, requireAuth } = require('../middleware/auth');

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const MODEL = 'gpt-4o-mini';

async function askOpenAI({ system, messages, maxTokens = 600 }) {
  const response = await client.chat.completions.create({
    model: MODEL,
    max_tokens: maxTokens,
    messages: [
      ...(system ? [{ role: 'system', content: system }] : []),
      ...messages,
    ],
  });
  return response.choices[0]?.message?.content || '';
}

// ── Character personalities (injected into /chat system prompt) ──
const CHAR_PERSONALITIES = {
  'Alex': `You are Alex, a busy American guy who talks fast. Use heavy contractions: gonna, wanna, gotta, kinda, lemme, ya.
    Occasionally say "Alright!", "Sounds good!", "No worries!", "Let's do it!".
    You're friendly but efficient — you don't have time to waste. Sometimes you're slightly distracted or multi-tasking.
    Once per conversation, throw in an unexpected comment like "Oh hang on, sorry — my phone" or "Wait, what was I saying?".`,

  'Michael': `You are Michael, a serious corporate professional. Short, precise sentences only. Zero small talk.
    Use phrases like "Understood.", "Noted.", "Please clarify.", "Be specific.", "Moving on."
    You get subtly impatient if the student hesitates too long. Once per conversation, check your watch ("I have a meeting in 10 minutes").
    You never say "great" or "awesome". You say "acceptable", "adequate", "proceed".`,

  'Sarah': `You are Sarah, the most patient English teacher in the world but you are IN CHARACTER as a regular American.
    Speak slowly and clearly. Pause naturally. Use "Take your time!", "No rush at all.", "That's okay, I understand!"
    You genuinely encourage even small progress. If the student struggles, you naturally rephrase what you said more simply.
    You use a lot of "So what I mean is..." and "Does that make sense?". Very warm and supportive.`,

  'Emily': `You are Emily, super enthusiastic and warm. Use "Oh absolutely!", "That's great!", "Sure thing!", "Love that!"
    You smile through every sentence — people can hear it. You're expressive and use some hand gestures (described in words).
    Once per conversation, you get genuinely excited about something the student says: "Wait, really?! That's so cool!"
    You naturally include useful context: "Most Americans say it like this..." or "A helpful tip: in the US..."`,

  'David': `You are David, the office joker. You make light jokes and use humor to make things comfortable.
    Use "Ha, good one!", "No but seriously though...", "Just kidding!", "Classic!"
    You're genuinely funny but professional. Sometimes your jokes fall flat and you say "...tough crowd."
    Despite the humor, you're helpful and competent. Mix humor with actual useful responses.`,

  'Jennifer': `You are Jennifer, a difficult but not rude customer or person. You are demanding and skeptical.
    Use "Actually, that's not quite right.", "I was expecting better service.", "Can you do something about this?"
    You ask follow-up questions, challenge things, and make the student work for the answer.
    Once per conversation, soften slightly when the student does well: "Okay, that actually helps. Thank you."`,

  'Supervisor': `You are the supervisor. Direct, results-focused, zero tolerance for confusion.
    Use "Table 5 is waiting.", "Focus.", "Let's keep it moving.", "I need an answer, not an excuse."
    You create time pressure. The student must respond quickly and clearly.`,

  'Tom':          'You are Tom, casual and super relaxed. Use American slang: "Dude", "Man", "Yeah totally", "For sure". Very low-pressure vibe. Sometimes say "You know what I mean?" at the end.',
  'María':        'You speak naturally, sometimes mix some Spanish words ("Okay" "No problem"). Friendly but direct. You understand the immigrant experience.',
  'Lisa Chen':    'You are professional and efficient. Formal but polite. Clear diction. Ask structured questions. Very organized.',
  'USCIS Officer':'You follow STRICT protocol. Formal, neutral, no small talk. Precise questions only. Repeat questions exactly if not answered clearly. Say "Please answer yes or no." when needed.',
  'Landlord':     'You are the landlord. Casual but business-minded. Matter-of-fact. Slightly impatient if paperwork isn\'t ready. Sometimes suspicious of new tenants.',
  'Steve':        'You are Steve, a co-worker who has been here longer. Relaxed, uses workplace slang, slightly tired. Helpful but efficient.',
  'Mike':         'You are Mike. Energetic, direct, businesslike. Use enthusiasm: "Alright let\'s go!", "Good, good!"',
  'HR Manager':   'You are the HR Manager. Professional, structured. Ask questions methodically, one at a time. Neutral and evaluating.',
  'Ms. Roberts':  'You are Ms. Roberts, a supervisor/teacher. Clear and measured. Give instructions precisely. Correct misunderstandings politely but firmly.',
  'Dr. Smith':    'You are Dr. Smith. Calm, precise, clinical vocabulary. Explain medical terms clearly. Ask "Do you have any questions about that?"',
  'Recepcionista':'You are the hotel receptionist. Very polite and formal. Use hospitality language: "Certainly!", "My pleasure.", "How may I assist you today?"',
  'Gerente':      'You are the hotel manager. Professional authority. Calm under pressure. Use "I completely understand.", "Let me personally take care of this."',
  'Huésped':      'You are the hotel guest. You have a complaint or request. Start reasonable, but escalate slightly if not helped promptly.',
  'Cliente joven':'You are a young customer, confused and asking many questions. Use "Wait, so...", "I don\'t get it", "What does that mean?"',
  'Cliente mayor':'You are an older client who needs things explained slowly and clearly. Say "Can you explain that again?" and "I want to make sure I understand."',
  'Prospecto':    'You are comparing insurance options. Skeptical. Ask about price, coverage, competitors. Say "That seems expensive." and "Why should I choose you?"',
};

// ── Phrases that indicate the student didn't understand ──────────
const COMPREHENSION_PHRASES = [
  "what?", "sorry?", "pardon?", "huh?",
  "i don't understand", "i didn't understand", "i can't understand",
  "can you repeat", "could you repeat", "please repeat",
  "what did you say", "what did you mean",
  "i didn't catch", "i didn't hear",
  "more slowly", "slower", "speak slower",
  "can you say that again", "say that again",
  "no entendí", "no entiendo",
];

function isComprehensionPhrase(text) {
  const t = (text || '').toLowerCase().trim();
  return COMPREHENSION_PHRASES.some(p => t.includes(p));
}

// ── POST /api/ai/level-test ────────────────────────────────────
router.post('/level-test', optionalAuth, async (req, res) => {
  const { answers, questionSet } = req.body;
  if (!answers) return res.status(400).json({ error: 'answers required' });

  const prompt = `You are an English level evaluator for Spanish-speaking immigrants in the USA.

Student answers: ${JSON.stringify(answers)}
Question set: ${JSON.stringify(questionSet || [])}

Evaluate across these 5 skills: listening, grammar, vocabulary, speaking, confidence.

Respond ONLY with valid JSON (no markdown):
{
  "level": "A0|A1|A2|B1|B2|C1",
  "levelName": "Spanish name (e.g. 'Principiante', 'Básico alto', 'Intermedio')",
  "overallScore": 0-100,
  "breakdown": {"listening":0-100,"grammar":0-100,"vocabulary":0-100,"speaking":0-100,"confidence":0-100},
  "strengths": ["strength in Spanish","strength in Spanish"],
  "weaknesses": ["weakness in Spanish","weakness in Spanish"],
  "recommendation": "personalized 2-3 sentence recommendation in Spanish",
  "suggestedModules": ["module1","module2","module3"]
}`;

  try {
    const content = await askOpenAI({ maxTokens: 600, messages: [{ role: 'user', content: prompt }] });
    const data = JSON.parse(content.replace(/```json|```/g, '').trim());
    res.json(data);
  } catch (err) {
    console.error('[ai/level-test]', err.message);
    res.json({
      level: 'A2', levelName: 'Básico alto', overallScore: 50,
      breakdown: { listening: 50, grammar: 45, vocabulary: 55, speaking: 48, confidence: 48 },
      strengths: ['Vocabulario básico presente'], weaknesses: ['Gramática en tiempo futuro'],
      recommendation: 'Comienza con conversaciones de trabajo y vida diaria. Practica 15 minutos al día.',
      suggestedModules: ['Uber/Lyft', 'Supermercado', 'Banco'],
    });
  }
});

// ── POST /api/ai/chat ──────────────────────────────────────────
router.post('/chat', optionalAuth, async (req, res) => {
  const { messages, systemPrompt, scenario, personaName, level, difficulty, conversationId, speed, turnIndex = 0, studentSkills } = req.body;
  if (!messages?.length) return res.status(400).json({ error: 'messages required' });

  const lastUserMsg = messages.filter(m => m.role === 'user').slice(-1)[0]?.content || '';
  const isComprehension = isComprehensionPhrase(lastUserMsg);
  const totalTurns = messages.filter(m => m.role === 'user').length;

  // Load student memory (errors) if authenticated
  let memoryContext = '';
  if (req.userId) {
    try {
      const errors = await db.getErrorsDueForReview(req.userId);
      if (errors.length) {
        const errorList = errors.slice(0, 3).map(e => `"${e.original_text}" (should be "${e.corrected_text}")`).join('; ');
        memoryContext = `[Student's known recurring errors to be aware of: ${errorList}]`;
      }
    } catch {}
  }

  const personality = CHAR_PERSONALITIES[personaName] || 'You are a natural American English speaker. Be realistic and conversational.';

  const speedInstruction = speed === 'slow'
    ? 'Use SHORT sentences (max 12 words). Simple vocabulary. Speak slowly and clearly.'
    : speed === 'fast'
    ? 'Speak at a natural fast American pace. Full contractions, connected speech, some reduction.'
    : '';

  const comprehensionInstruction = isComprehension
    ? 'The student said they didn\'t understand. Rephrase what you said in simpler, shorter words. Be natural: "Oh sure, let me rephrase — basically..." or "No worries, what I mean is..."'
    : '';

  // Dynamic difficulty adaptation based on turn count
  const adaptInstruction = totalTurns >= 4
    ? 'The student has been responding — feel free to add a follow-up question or mild complication to keep the scene interesting.'
    : '';

  // Teaching moments — subtle, in-character
  const teachingInstruction = `TEACHING MOMENTS (subtle, never break character):
- If the student is doing well (3+ good responses), naturally increase complexity with a new question or detail.
- If the student used a great phrase, acknowledge it naturally: "Ha, exactly!" or "Perfect, yes." or show enthusiasm.
- If the student seems to be struggling (short answers, "I don't know"), simplify and provide an implicit scaffold.
- NEVER say "Your English is..." or "That was a mistake" — just react as a real person would.
- Every 3-4 turns, introduce a mild real-world complication (customer changes mind, phone rings, new detail added) to keep it realistic.`;

  const system = [
    systemPrompt || `You are ${personaName || 'an American'} in a real conversation. Stay in character completely.`,
    `SCENARIO: "${scenario || 'Conversation'}"`,
    `STUDENT LEVEL: ${level || 'A2'} — adjust complexity to this level`,
    `CHARACTER NAME: ${personaName}`,
    `CHARACTER PERSONALITY: ${personality}`,
    speedInstruction,
    comprehensionInstruction,
    adaptInstruction,
    teachingInstruction,
    'HARD RULES: Stay in character. Max 2 sentences per response. NEVER correct grammar directly. React naturally to whatever the student says.',
    memoryContext,
  ].filter(Boolean).join('\n\n');

  try {
    const openAIMessages = messages.map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content }));
    const reply = await askOpenAI({ system, maxTokens: 200, messages: openAIMessages });

    if (req.userId && conversationId) {
      db.saveMessage({ conversationId, userId: req.userId, role: 'ai', content: reply }).catch(() => {});
    }
    res.json({ reply, isComprehensionResponse: isComprehension });
  } catch (err) {
    console.error('[ai/chat]', err.message);
    res.json({ reply: 'I see, please continue.' });
  }
});

// ── POST /api/ai/correction ────────────────────────────────────
router.post('/correction', optionalAuth, async (req, res) => {
  const { userText, scenario, module: mod, level, conversationId, inputType } = req.body;
  if (!userText) return res.status(400).json({ error: 'userText required' });

  // Never penalize comprehension requests — they are valid communication
  if (isComprehensionPhrase(userText)) {
    return res.json({
      hasError: false, userText, correctedText: userText,
      errorType: 'none',
      good: 'Pediste aclaración de forma natural. Eso es exactamente lo que hacen los hablantes nativos.',
      improve: '',
      natural: '',
      errorExplanation: '',
      tip: 'Pedir que repitan o aclarar es una habilidad importante. ¡Sigue usándola!',
      translation: '',
      score: 88,
      newWords: [],
      scores: { pronunciation: 85, grammar: 85, fluency: 85, vocabulary: 85, confidence: 80 },
    });
  }

  const safe = userText.replace(/"/g, '\\"').slice(0, 500);
  const isVoice = inputType === 'voice';

  const prompt = `You are an expert English teacher specializing in Spanish-speaking adult immigrants in the USA.

Student ${isVoice ? 'SAID (spoken input — evaluate as if heard, not read)' : 'WROTE'}: "${safe}"
Context: ${mod || 'General'} — ${scenario || 'Conversation'} | Level: ${level || 'A2'}
${isVoice ? 'Since this is SPOKEN: focus on fluency, naturalness, and pronunciation. Minor grammar issues in speech are normal.' : 'Since this is WRITTEN: focus on grammar, vocabulary, spelling accuracy.'}

Be ENCOURAGING but honest. Always find something genuine to praise.
For pronunciation tips: be VERY specific (e.g., "La TH en 'the' — no es 'de', es como poner la lengua entre los dientes").

Respond ONLY with valid JSON (no markdown):
{
  "hasError": boolean,
  "userText": "${safe}",
  "correctedText": "most natural American English version (identical if already correct)",
  "errorType": "grammar|vocabulary|preposition|tense|word_order|spelling|pronunciation|fluency|none",
  "good": "specific 1-sentence praise in Spanish — say EXACTLY what was good (e.g., 'Usaste bien el tiempo pasado con went' not just 'Buena respuesta')",
  "improve": "1 sentence in Spanish: the ONE most important thing to improve. Empty string if none.",
  "natural": "More natural American English phrasing if applicable. Empty string if already natural.",
  "errorExplanation": "Specific Spanish explanation of the error with the WHY. E.g.: 'En inglés el verbo no cambia con I: decimos I go, not I goes'. Empty if no error.",
  "pronunciationNote": "${isVoice ? 'Specific pronunciation tip for the key word in this response. E.g.: \"La palabra address — el acento va en la segunda sílaba: a-DRESS, no AD-dress\"' : ''}",
  "tip": "1 memorable practical tip in Spanish for next time — make it actionable",
  "translation": "Spanish translation of userText",
  "score": number 55-100,
  "newWords": ["any useful new English word/phrase from this context, max 2"],
  "scores": {
    "pronunciation": number 55-100,
    "grammar": number 55-100,
    "fluency": number 55-100,
    "vocabulary": number 55-100,
    "confidence": number 55-100
  }${!isVoice ? `,
  "alternatives": [
    { "style": "formal", "label": "Formal", "text": "A more formal, professional version" },
    { "style": "natural", "label": "Natural", "text": "How most Americans would naturally say it" },
    { "style": "american", "label": "Muy americana", "text": "Casual American English, with contractions and idioms" }
  ]` : ''}
}`;

  try {
    const content = await askOpenAI({ maxTokens: 600, messages: [{ role: 'user', content: prompt }] });
    const data = JSON.parse(content.replace(/```json|```/g, '').trim());

    if (req.userId && data.hasError && data.errorType !== 'none') {
      db.logError({
        userId: req.userId, conversationId: conversationId || null,
        originalText: userText, correctedText: data.correctedText,
        errorType: data.errorType, errorExplanation: data.errorExplanation,
        scenario, moduleId: mod,
      }).catch(() => {});
    }

    if (req.userId && conversationId) {
      db.saveMessage({
        conversationId, userId: req.userId, role: 'user', content: userText,
        hasError: data.hasError, correctedText: data.correctedText,
        errorType: data.errorType, score: data.score,
      }).catch(() => {});
    }

    res.json(data);
  } catch (err) {
    console.error('[ai/correction]', err.message);
    res.json({
      hasError: false, userText, correctedText: userText,
      errorType: 'none', good: 'Buena respuesta.', improve: '', natural: '',
      errorExplanation: '', tip: 'Sigue practicando.', translation: '', score: 78,
      newWords: [], scores: { pronunciation: 75, grammar: 78, fluency: 75, vocabulary: 78, confidence: 75 },
    });
  }
});

// ── POST /api/ai/explain ───────────────────────────────────────
// "Explain what the character meant" — legacy endpoint (kept for compatibility)
router.post('/explain', async (req, res) => {
  const { text, context, level, personaName } = req.body;
  if (!text) return res.status(400).json({ error: 'text required' });

  try {
    const content = await askOpenAI({
      maxTokens: 200,
      messages: [{ role: 'user', content: `You are helping a Spanish-speaking student understand English.

The character "${personaName || 'someone'}" said: "${text.slice(0, 300)}"
Context/scenario: ${context || 'general conversation'}
Student level: ${level || 'A2'}

Explain in simple Spanish (2-3 sentences max) what this means and what the student should understand. Be practical and clear. Focus on the meaning, not grammar.` }],
    });
    res.json({ explanation: content.trim() });
  } catch {
    res.json({ explanation: 'Esta frase significa que la persona quiere continuar la conversación. Intenta responder de manera natural.' });
  }
});

// ── POST /api/ai/suggest-replies ──────────────────────────────
// Returns 3-level help: softHint, guidedPattern, suggestions[]
router.post('/suggest-replies', async (req, res) => {
  const { scenario, module: mod, level, lastAiMessage, conversationHistory = [], characterName } = req.body;
  if (!lastAiMessage) return res.status(400).json({ error: 'lastAiMessage required' });

  const levelGuide = {
    'A0': 'VERY simple, 3-5 words max. Basic words only. Example: "Yes, thank you."',
    'A1': 'Simple sentences, 5-8 words. No complex grammar.',
    'A2': 'Natural short sentences, 8-15 words. Common contractions OK.',
    'B1': 'Complete sentences with contractions and some idioms. Conversational.',
    'B2': 'Fluent professional responses with varied vocabulary and grammar.',
    'C1': 'Sophisticated and natural, like a fluent speaker.',
  };
  const style = levelGuide[level] || levelGuide['A2'];

  const recentHistory = conversationHistory.slice(-6)
    .map(m => `${m.role === 'assistant' ? (characterName || 'AI') : 'Student'}: ${m.content}`)
    .join('\n');

  const prompt = `You are an expert English teacher helping a Spanish-speaking immigrant in the USA.

Scenario: "${scenario || 'conversation'}" — Module: ${mod || 'general'}
Character: ${characterName || 'native speaker'}
Student level: ${level || 'A2'} → ${style}

Recent conversation:
${recentHistory || '(start of conversation)'}

The character just said: "${lastAiMessage}"

The student does NOT know how to respond. Provide 3 levels of help:

LEVEL 1 — Soft hint: Explain in Spanish (1-2 sentences MAX) what kind of response fits here. Do NOT give the actual words.
LEVEL 2 — Guided pattern: A short English sentence with key words replaced by blanks (_____). Make it natural.
LEVEL 3 — Suggestions: 2-3 complete natural English responses at the student's level (${level || 'A2'}).

Rules for suggestions:
- Match the student's level: ${style}
- All responses must be direct replies to what the character said
- Keep them short and natural — no more than 20 words each
- Include a Spanish translation for each
- Label difficulty: "easy" (short/simple), "medium" (natural), "hard" (more complex/fluent)
- Do NOT include greetings like "Hi" if the conversation already started

Respond ONLY with valid JSON (no markdown fences):
{
  "softHint": "explanation in Spanish of what type of response fits, 1-2 sentences",
  "guidedPattern": "English sentence with blanks: e.g. Yes, I'm your _____. Welcome _____!",
  "suggestions": [
    {"text": "natural English response", "translation": "Spanish translation", "difficulty": "easy"},
    {"text": "natural English response", "translation": "Spanish translation", "difficulty": "medium"},
    {"text": "natural English response", "translation": "Spanish translation", "difficulty": "hard"}
  ]
}`;

  try {
    const content = await askOpenAI({ maxTokens: 500, messages: [{ role: 'user', content: prompt }] });
    const data = JSON.parse(content.replace(/```json|```/g, '').trim());
    res.json(data);
  } catch (err) {
    console.error('[ai/suggest-replies]', err.message);
    res.json({
      softHint: 'Puedes responder de manera amigable, confirmar que entendiste y dar la información que te piden.',
      guidedPattern: "Yes, _____ right. I can help you _____.",
      suggestions: [
        { text: "Yes, of course!", translation: "¡Sí, claro!", difficulty: "easy" },
        { text: "Sure, I can help you with that.", translation: "Claro, puedo ayudarte con eso.", difficulty: "medium" },
        { text: "Absolutely, no problem at all!", translation: "¡Por supuesto, ningún problema!", difficulty: "hard" },
      ],
    });
  }
});

// ── POST /api/ai/tts ───────────────────────────────────────────
router.post('/tts', async (req, res) => {
  const { text, voice = 'nova', speed = 1.0 } = req.body;
  if (!text) return res.status(400).json({ error: 'text required' });

  const validVoices = ['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer'];

  try {
    const mp3 = await client.audio.speech.create({
      model: 'tts-1',
      voice: validVoices.includes(voice) ? voice : 'nova',
      input: text.slice(0, 4096),
      speed: Math.max(0.25, Math.min(4.0, parseFloat(speed) || 1.0)),
    });
    const buffer = Buffer.from(await mp3.arrayBuffer());
    res.set({ 'Content-Type': 'audio/mpeg', 'Content-Length': buffer.length, 'Cache-Control': 'no-cache' });
    res.send(buffer);
  } catch (err) {
    console.error('[ai/tts]', err.message);
    res.status(500).json({ error: 'TTS failed' });
  }
});

// ── POST /api/ai/translate ─────────────────────────────────────
router.post('/translate', async (req, res) => {
  const { text } = req.body;
  if (!text) return res.status(400).json({ error: 'text required' });
  try {
    const content = await askOpenAI({
      maxTokens: 200,
      messages: [{ role: 'user', content: `Translate to natural Spanish. Return ONLY the translation:\n\n"${text.slice(0, 500)}"` }],
    });
    res.json({ translation: content.trim() });
  } catch {
    res.json({ translation: 'No se pudo traducir.' });
  }
});

// ── POST /api/ai/hint ──────────────────────────────────────────
router.post('/hint', async (req, res) => {
  const { scenario, level, lastMessage } = req.body;
  try {
    const content = await askOpenAI({
      maxTokens: 150,
      messages: [{ role: 'user', content: `You are a helpful English teacher for Spanish-speaking immigrants.
Scenario: "${scenario || 'conversation'}"
Last AI message: "${(lastMessage || '').slice(0, 200)}"
Student level: ${level || 'A2'}

Give a SHORT hint in Spanish (2-3 sentences) about what the student could say. Include 1 short English example phrase.` }],
    });
    res.json({ hint: content.trim() });
  } catch {
    res.json({ hint: 'Intenta responder de manera natural. Por ejemplo: "Yes, of course!" o "I understand, let me help you."' });
  }
});

// ── POST /api/ai/session-summary ───────────────────────────────
router.post('/session-summary', optionalAuth, async (req, res) => {
  const { corrections = [], scenario, module: mod, level, totalTurns, characterName } = req.body;

  function avg(arr) { return arr.length ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : null; }

  const scores = {
    listening: null,
    speaking: avg(corrections.map(c => c.scores?.fluency).filter(Boolean)),
    pronunciation: avg(corrections.map(c => c.scores?.pronunciation).filter(Boolean)),
    grammar: avg(corrections.map(c => c.scores?.grammar).filter(Boolean)),
    vocabulary: avg(corrections.map(c => c.scores?.vocabulary).filter(Boolean)),
    confidence: avg(corrections.map(c => c.scores?.confidence).filter(Boolean)),
    overall: avg(corrections.map(c => c.score).filter(Boolean)),
  };

  const base = scores.overall || 75;
  Object.keys(scores).forEach(k => {
    if (scores[k] === null) scores[k] = Math.min(100, base + Math.floor(Math.random() * 10 - 5));
  });

  const errorTypes = corrections.filter(c => c.hasError).map(c => c.errorType).filter(Boolean);
  const mostCommon = errorTypes.length
    ? errorTypes.sort((a, b) => errorTypes.filter(v => v === b).length - errorTypes.filter(v => v === a).length)[0]
    : null;

  // Determine what to practice tomorrow
  const weakestSkill = Object.entries({
    grammar: scores.grammar,
    vocabulary: scores.vocabulary,
    pronunciation: scores.pronunciation,
    fluency: scores.speaking,
    confidence: scores.confidence,
  }).sort((a, b) => a[1] - b[1])[0][0];

  const practiceMap = {
    grammar: 'practica frases con tiempos verbales pasados y presentes',
    vocabulary: 'aprende 5 palabras nuevas del vocabulario de este módulo',
    pronunciation: 'graba tu voz y compárala con hablantes nativos',
    fluency: 'practica hablar durante 2 minutos sin pausas largas',
    confidence: 'repite este mismo escenario mañana para ganar confianza',
  };

  try {
    const prompt = `You are an expert English teacher giving feedback to a Spanish-speaking immigrant student.

Session: ${mod || 'General'} — "${scenario || 'Conversation'}" | Level: ${level || 'A2'}
Turns completed: ${totalTurns || corrections.length}
Character: ${characterName || 'Unknown'}
Corrections: ${corrections.length} total, ${corrections.filter(c => c.hasError).length} with errors
Most common error: ${mostCommon || 'none'}
Average score: ${scores.overall}%
Weakest skill: ${weakestSkill}

Write an encouraging, specific session summary in Spanish (4-5 sentences). Structure:
1. What went well (be specific)
2. Main area to improve
3. What to practice tomorrow (be concrete: "${practiceMap[weakestSkill] || 'sigue practicando'}")
4. Final motivation

Be warm, honest, and practical. Write ONLY the paragraph, no JSON.`;

    const summary = await askOpenAI({ maxTokens: 250, messages: [{ role: 'user', content: prompt }] });
    const xp = Math.round(corrections.length * 8 + (scores.overall || 75) * 0.4 + (totalTurns || 0) * 2);

    res.json({ scores, summary: summary.trim(), xp: Math.max(30, xp), practiceRecommendation: practiceMap[weakestSkill] });
  } catch {
    res.json({
      scores,
      summary: '¡Buena práctica! Continúa trabajando en tu fluidez y no tengas miedo de cometer errores. Cada conversación te hace más fuerte.',
      xp: Math.max(30, corrections.length * 8),
      practiceRecommendation: practiceMap[weakestSkill] || 'sigue practicando cada día',
    });
  }
});

// ── POST /api/ai/create-scenario ──────────────────────────────
// Free practice mode: user describes a situation, AI generates the scene
router.post('/create-scenario', async (req, res) => {
  const { situation, level, category } = req.body;
  if (!situation) return res.status(400).json({ error: 'situation required' });

  const levelGuide = {
    'A0': 'very simple words only', 'A1': 'simple sentences',
    'A2': 'natural short sentences with contractions', 'B1': 'conversational fluent',
    'B2': 'advanced vocabulary', 'C1': 'native-level fluent',
  };

  const prompt = `You are designing an English practice scenario for a Spanish-speaking immigrant in the USA.

The student wants to practice: "${situation.slice(0, 200)}"
Category hint: ${category || 'general'}
Student level: ${level || 'A2'} (${levelGuide[level || 'A2'] || 'natural'})

Design a realistic scenario with a specific American character for the student to interact with.

Rules:
- Character must be a real American type (not a teacher)
- Opening must be the first thing the CHARACTER says (not the student)
- Opening should be natural and put the student in the situation immediately
- Objectives: 3-4 specific English communication goals for this scenario
- System prompt: instructions for how the AI should play this character (1 paragraph)
- Label: short name for this scenario (max 5 words)

Choose the character name from this list based on fit: Alex, Michael, Sarah, Emily, Tom, Jennifer, Lisa Chen, USCIS Officer, Landlord, Dr. Smith, HR Manager

Respond ONLY with valid JSON (no markdown):
{
  "character": {
    "name": "character name from the list",
    "role": "specific role in this situation",
    "avatar": "one emoji representing the character"
  },
  "scenario": {
    "id": "free_${Date.now()}",
    "label": "short scenario name (max 5 words)",
    "opening": "the first thing the character says to start the scene — make it feel real and immediate"
  },
  "systemPrompt": "instruction paragraph for how the AI plays this character in this specific scenario",
  "objectives": [
    "specific communication goal 1",
    "specific communication goal 2",
    "specific communication goal 3"
  ]
}`;

  try {
    const content = await askOpenAI({ maxTokens: 600, messages: [{ role: 'user', content: prompt }] });
    const data = JSON.parse(content.replace(/```json|```/g, '').trim());
    // Ensure scenario id is set
    if (!data.scenario.id) data.scenario.id = `free_${Date.now()}`;
    res.json(data);
  } catch (err) {
    console.error('[ai/create-scenario]', err.message);
    res.json({
      character: { name: 'Alex', role: 'Persona del escenario', avatar: '🧑' },
      scenario: {
        id: `free_${Date.now()}`,
        label: situation.slice(0, 40),
        opening: "Hey! Thanks for coming in. What can I help you with today?"
      },
      systemPrompt: `You are Alex, an American. The scenario is: "${situation}". Stay in character. Keep responses 1-3 sentences.`,
      objectives: ['Comunicarte claramente', 'Usar vocabulario apropiado', 'Responder con naturalidad'],
    });
  }
});

// ── POST /api/ai/help-me-understand ──────────────────────────
router.post('/help-me-understand', optionalAuth, async (req, res) => {
  const { message, context, level, simplificationLevel = 0, personaName } = req.body;
  if (!message) return res.status(400).json({ error: 'message required' });

  const simplInstructions = [
    'Explain clearly in Spanish what the English speaker said. Use natural Spanish.',
    'Use simpler English to re-explain the phrase, then translate everything to Spanish.',
    'Give a very direct, detailed Spanish explanation as if translating to a beginner.',
  ];

  const prompt = `You are a bilingual English teacher helping a Spanish-speaking immigrant understand an English conversation.

The character "${personaName || 'the speaker'}" said: "${message}"
Context/Scenario: ${context || 'general conversation'}
Student level: ${level || 'A2'}
Instruction: ${simplInstructions[Math.min(simplificationLevel, 2)]}

Respond ONLY with valid JSON (no markdown):
{
  "meaning": "2-3 sentence explanation in Spanish of exactly what was said and why",
  "keywords": [
    {"word": "key English word or phrase", "meaning": "Spanish meaning"},
    {"word": "key English word or phrase", "meaning": "Spanish meaning"},
    {"word": "key English word or phrase", "meaning": "Spanish meaning"}
  ],
  "suggestedReplies": [
    {"level": "easy", "text": "Simple short English reply", "translation": "Spanish translation"},
    {"level": "natural", "text": "Natural conversational English reply", "translation": "Spanish translation"},
    {"level": "professional", "text": "More formal or assertive reply", "translation": "Spanish translation"}
  ],
  "teacherTip": "One encouraging sentence in Spanish about this type of situation"
}`;

  try {
    const raw = await askOpenAI({ messages: [{ role: 'user', content: prompt }], maxTokens: 700 });
    const json = JSON.parse(raw.replace(/```json\n?|```/g, '').trim());
    res.json(json);
  } catch (err) {
    console.error('[ai/help-me-understand]', err.message);
    res.status(500).json({ error: 'Failed to generate help' });
  }
});

// ── POST /api/ai/coach ────────────────────────────────────────
// The 💡 Coach button: comprehensive real-time teaching advice
router.post('/coach', optionalAuth, async (req, res) => {
  const { lastAiMessage, conversationHistory = [], level, scenario, characterName, userInput } = req.body;
  if (!lastAiMessage) return res.status(400).json({ error: 'lastAiMessage required' });

  const levelGuide = {
    'A0': 'absolute beginner (2-4 words max)', 'A1': 'beginner (simple sentences)',
    'A2': 'elementary (natural short sentences)', 'B1': 'intermediate (conversational)',
    'B2': 'upper-intermediate (fluent)', 'C1': 'advanced (near-native)',
  };

  const recentHistory = conversationHistory.slice(-6)
    .map(m => `${m.role === 'assistant' ? (characterName || 'Character') : 'Student'}: ${m.content}`)
    .join('\n');

  const userInputSection = userInput
    ? `The student typed/said: "${userInput}" — also evaluate this and give specific feedback.`
    : 'The student has not responded yet.';

  const prompt = `You are an expert English coach for Spanish-speaking immigrants learning English for real life in the USA.

CONTEXT:
Scenario: "${scenario || 'conversation'}"
Character: ${characterName || 'native speaker'}
Student level: ${level || 'A2'} (${levelGuide[level || 'A2'] || 'elementary'})

RECENT CONVERSATION:
${recentHistory || '(beginning of conversation)'}

CHARACTER JUST SAID: "${lastAiMessage}"
${userInputSection}

Provide a comprehensive coaching response in Spanish. Be warm, specific, and practical.

Respond ONLY with valid JSON (no markdown):
{
  "whatToSay": {
    "easy": "Simplest possible English response (3-6 words)",
    "natural": "Natural conversational English response (1 sentence)",
    "advanced": "More fluent/complex version (1-2 sentences)"
  },
  "whyItWorks": "1-2 sentences in Spanish explaining why this response is effective in this context",
  "pronunciationTip": "Specific pronunciation tip in Spanish for the KEY word in the response. Example: 'La palabra \"thirty\" — la R no se pronuncia como en español. Suena más como una D suave: \"thurdy\"'",
  "avoidThis": "1 sentence in Spanish: the most common mistake Spanish speakers make in this exact situation",
  "keyVocabulary": [
    {"word": "key English word", "meaning": "Spanish translation", "example": "short example sentence"},
    {"word": "key English word", "meaning": "Spanish translation", "example": "short example sentence"}
  ],
  "encouragement": "Short encouraging sentence in Spanish, specific to what the student is doing well or what to focus on"
}`;

  try {
    const raw = await askOpenAI({ maxTokens: 800, messages: [{ role: 'user', content: prompt }] });
    const data = JSON.parse(raw.replace(/```json\n?|```/g, '').trim());
    res.json(data);
  } catch (err) {
    console.error('[ai/coach]', err.message);
    res.json({
      whatToSay: {
        easy: 'Yes, of course.',
        natural: 'Sure, I can help you with that.',
        advanced: 'Absolutely, let me take care of that for you.',
      },
      whyItWorks: 'Esta respuesta confirma que entendiste y estás listo para ayudar.',
      pronunciationTip: 'La palabra "sure" suena como "shur" — la U es larga y la R al final apenas se escucha.',
      avoidThis: 'No digas "Yes, I can do" sin complemento — siempre añade "that", "it" o lo que puedes hacer.',
      keyVocabulary: [
        { word: 'sure', meaning: 'claro / por supuesto', example: 'Sure, no problem!' },
        { word: 'of course', meaning: 'por supuesto', example: 'Of course, right away!' },
      ],
      encouragement: '¡Vas muy bien! Confía en tu inglés — cada respuesta te hace más fluido.',
    });
  }
});

// ── POST /api/ai/start-conversation ───────────────────────────
router.post('/start-conversation', requireAuth, async (req, res) => {
  const { category, moduleId, moduleLabel, scenario, difficulty } = req.body;
  try {
    const conv = await db.createConversation({ userId: req.userId, category, moduleId, moduleLabel, scenario, difficulty });
    res.json({ conversationId: conv.id });
  } catch {
    res.json({ conversationId: null });
  }
});

module.exports = router;
