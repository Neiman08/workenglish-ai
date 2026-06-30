import { useState } from 'react';
import { T } from '../styles/tokens.js';
import { Card, Pill, Bar } from '../components/UI.jsx';
import { ai as aiApi } from '../lib/api.js';

const FALLBACK = {
  level: 'A2', levelName: 'Básico alto', overallScore: 55,
  breakdown: { listening: 50, grammar: 50, vocabulary: 60, speaking: 50, confidence: 50 },
  recommendation: 'Comienza con conversaciones de trabajo y vida diaria.',
  suggestedModules: ['Uber/Lyft', 'Supermercado', 'Banco'],
};

const QUESTIONS = [
  // Listening — audio field stores the phrase; q text never reveals it
  { id: 'q1', skill: 'listening', audio: 'Where do you work?', q: '🔊 Escucha el audio — ¿Qué te están preguntando?', opts: ['Tu nombre', 'Tu lugar de trabajo', 'Tu edad', 'Tu dirección'], correct: 1 },
  { id: 'q2', skill: 'listening', audio: 'Can you repeat that, please?', q: '🔊 Escucha el audio — ¿Qué quiere la persona?', opts: ['Que te vayas', 'Que repitas algo', 'Que pagues', 'Que esperes'], correct: 1 },
  // Grammar
  { id: 'q3', skill: 'grammar', q: 'Choose the correct sentence:', opts: ["He don't like coffee.", "He doesn't likes coffee.", "He doesn't like coffee.", "He not like coffee."], correct: 2 },
  { id: 'q4', skill: 'grammar', q: 'Complete: "The meeting ___ at 9 AM tomorrow."', opts: ['start', 'starts', 'started', 'starting'], correct: 1 },
  { id: 'q5', skill: 'grammar', q: 'Choose the correct sentence:', opts: ["I have work here since 2020.", "I working here since 2020.", "I've been working here since 2020.", "I am work here since 2020."], correct: 2 },
  // Vocabulary
  { id: 'q6', skill: 'vocabulary', q: 'What does "overtime" mean?', opts: ['Working before your shift', 'Extra hours beyond regular schedule', 'Taking a break', 'Time off work'], correct: 1 },
  { id: 'q7', skill: 'vocabulary', q: 'What does "benefits" mean in a job offer?', opts: ['Base salary', 'Health insurance, vacation, etc.', 'Commission', 'Overtime pay'], correct: 1 },
  { id: 'q8', skill: 'vocabulary', q: 'A customer says "I\'d like to place an order." This means:', opts: ['They want to leave', 'They want to make an order', 'They want to pay', 'They want to complain'], correct: 1 },
  // Speaking (pick best response)
  { id: 'q9', skill: 'speaking', q: 'A customer says "Can I speak to the manager?" You say:', opts: ['No.', "He's busy.", 'Of course, please hold one moment.', 'Call back later.'], correct: 2 },
  { id: 'q10', skill: 'speaking', q: 'How do you answer the phone at work professionally?', opts: ['What?', 'Hello, this is [name], how can I help you?', "Who's calling?", 'Yeah?'], correct: 1 },
  // Confidence (self-report, no correct answer)
  { id: 'q11', skill: 'confidence', q: '¿Qué tan cómodo te sientes hablando inglés con un extraño?', opts: ['Muy nervioso', 'Algo nervioso', 'Cómodo', 'Muy cómodo'], correct: null },
  { id: 'q12', skill: 'confidence', q: '¿Con qué frecuencia evitas hablar inglés por miedo a errores?', opts: ['Siempre', 'Frecuentemente', 'A veces', 'Casi nunca'], correct: null },
];

const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

function speakPhrase(phrase, { onStart, onEnd } = {}) {
  if (!canSpeak) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(phrase);
  u.lang = 'en-US';
  u.rate = 0.9;
  if (onStart) u.onstart = onStart;
  if (onEnd) u.onend = onEnd;
  // Small delay fixes Safari not firing onstart reliably
  setTimeout(() => window.speechSynthesis.speak(u), 50);
}

const SKILL_LABELS = {
  listening: '🎧 Listening',
  grammar: '📝 Grammar',
  vocabulary: '📚 Vocabulary',
  speaking: '🗣️ Speaking',
  confidence: '💪 Confidence',
};

export default function OnboardingStep3({ onComplete, onBack }) {
  const [cur, setCur] = useState(0);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [revealPhrase, setRevealPhrase] = useState(null);

  const q = QUESTIONS[cur];

  const handlePlay = () => {
    if (!q.audio) return;
    speakPhrase(q.audio, {
      onStart: () => setPlaying(true),
      onEnd: () => setPlaying(false),
    });
  };

  const submit = async (finalAnswers) => {
    setLoading(true);
    const result = await aiApi.levelTest({ answers: Object.values(finalAnswers), questionSet: QUESTIONS }).catch(() => null);
    setLoading(false);
    onComplete(result || FALLBACK);
  };

  const pick = (idx) => {
    const a = {
      ...answers,
      [q.id]: {
        // Send the audio phrase to AI so it can evaluate correctly
        question: q.audio ? q.audio : q.q,
        chosen: q.opts[idx],
        correct: q.correct !== null ? q.opts[q.correct] : null,
        isCorrect: q.correct !== null ? idx === q.correct : null,
        skill: q.skill,
      },
    };
    setAnswers(a);

    const isLast = cur >= QUESTIONS.length - 1;

    if (q.skill === 'listening' && q.audio) {
      if (canSpeak) window.speechSynthesis.cancel();
      setPlaying(false);
      setRevealPhrase(q.audio);

      setTimeout(async () => {
        setRevealPhrase(null);
        if (!isLast) {
          setCur(c => c + 1);
        } else {
          await submit(a);
        }
      }, 1800);
      return;
    }

    if (!isLast) { setTimeout(() => setCur(c => c + 1), 250); return; }
    submit(a);
  };

  if (loading) return (
    <div style={{ minHeight: '100vh', background: T.bg, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ fontSize: 48, animation: 'spin 1s linear infinite' }}>⚙️</div>
      <div style={{ fontWeight: 700, marginTop: 16 }}>Analizando tu nivel...</div>
      <div style={{ color: T.muted, fontSize: 13, marginTop: 4 }}>Evaluando listening, grammar, vocabulary, speaking y confidence</div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  return (
    <div style={{ minHeight: '100vh', background: T.bg, padding: 24 }}>
      {/* Header */}
      <div style={{ paddingTop: 40, marginBottom: 24 }}>
        <div style={{ display: 'flex', gap: 4, marginBottom: 16 }}>
          {[1, 2, 3].map(s => (
            <div key={s} style={{ flex: 1, height: 4, borderRadius: 4, background: T.purple }} />
          ))}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
          <span style={{ fontSize: 13, color: T.muted }}>Paso 3 de 3 — Pregunta {cur + 1}/{QUESTIONS.length}</span>
          <Pill color={T.blueLight}>{SKILL_LABELS[q.skill]}</Pill>
        </div>
        <Bar pct={(cur / QUESTIONS.length) * 100} color={T.purple} h={6} />
      </div>

      {/* Question text */}
      <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 20, lineHeight: 1.4 }}>{q.q}</div>

      {/* Audio button — only for listening questions, hidden during reveal */}
      {q.skill === 'listening' && q.audio && !revealPhrase && (
        <div style={{ marginBottom: 24, textAlign: 'center' }}>
          <button
            onClick={handlePlay}
            disabled={playing}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              padding: '13px 28px',
              borderRadius: 50,
              border: `2px solid ${T.purple}`,
              background: playing ? T.purple : 'transparent',
              color: playing ? '#fff' : T.purpleLight,
              fontSize: 15,
              fontWeight: 700,
              cursor: playing ? 'default' : 'pointer',
              transition: 'all 0.2s',
              letterSpacing: 0.3,
            }}
          >
            <span style={{ fontSize: 22, lineHeight: 1 }}>{playing ? '🔊' : '🔈'}</span>
            {playing ? 'Reproduciendo...' : 'Escuchar'}
          </button>
          <div style={{ fontSize: 12, color: T.muted, marginTop: 8 }}>
            Escucha bien antes de responder
          </div>
        </div>
      )}

      {/* Reveal: shown after answering a listening question */}
      {revealPhrase && (
        <div style={{
          background: T.purple + '18',
          border: `1px solid ${T.purple}55`,
          borderRadius: 14,
          padding: '16px 20px',
          marginBottom: 20,
          textAlign: 'center',
        }}>
          <div style={{ fontSize: 12, color: T.muted, marginBottom: 6 }}>La frase era:</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: T.purpleLight }}>
            &ldquo;{revealPhrase}&rdquo;
          </div>
        </div>
      )}

      {/* Answer options — hidden during reveal */}
      {!revealPhrase && q.opts.map((opt, i) => (
        <Card key={i} onClick={() => pick(i)} style={{ padding: '16px 18px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 28, height: 28, borderRadius: '50%',
              background: T.card2, border: `1px solid ${T.borderLight}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 12, fontWeight: 700, color: T.muted, flexShrink: 0,
            }}>
              {String.fromCharCode(65 + i)}
            </div>
            <span style={{ fontSize: 14 }}>{opt}</span>
          </div>
        </Card>
      ))}

      {cur === 0 && !revealPhrase && (
        <div style={{ textAlign: 'center', marginTop: 8 }}>
          <span onClick={onBack} style={{ color: T.muted, cursor: 'pointer', fontSize: 13, textDecoration: 'underline' }}>
            ← Volver al paso 2
          </span>
        </div>
      )}
    </div>
  );
}
