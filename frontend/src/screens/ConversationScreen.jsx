// ================================================================
// ConversationScreen — Premium AI Conversations
// Features: multi-character, speed control, objectives, "🆘 Ayúdame",
//           "¿Qué puedo decir?" with 3-level help + practice mode,
//           comprehension detection, enhanced results, real voices
// ================================================================
import { useState, useEffect, useRef, useCallback, useMemo, memo } from 'react';
import { T } from '../styles/tokens.js';
import { ai as aiApi, stats as statsApi } from '../lib/api.js';
import { playCharacterVoice, startListening, getPersonaVoice, getCharacter, CHARACTERS, SPEEDS, CAN_LISTEN, ACCENT_LABELS } from '../lib/voice.js';
import TeacherAvatar from '../components/TeacherAvatar.jsx';
import useMicLevel from '../hooks/useMicLevel.js';

const MAX_TURNS = 8;

// Only 'real-life' (and exam, which mirrors it) mixes audio/text turns.
// Speaking/Listening/Writing each have a single fixed AI turn type — see getTurnMode.
const MIXED_TURN_SEQUENCE = [
  { ai: 'audio' }, { ai: 'audio' }, { ai: 'text' },
  { ai: 'audio' }, { ai: 'audio' }, { ai: 'text' },
];

function getTurnMode(mode, turnIndex) {
  if (mode === 'speaking')  return { ai: 'audio' };
  if (mode === 'listening') return { ai: 'audio' };
  if (mode === 'writing')   return { ai: 'text' };
  return MIXED_TURN_SEQUENCE[turnIndex % MIXED_TURN_SEQUENCE.length]; // reallife, exam
}

const P = {
  LOADING_AUDIO : 'loading-audio',
  AI_PLAYING    : 'ai-playing',
  AI_DONE       : 'ai-done',
  PROCESSING    : 'processing',
  CORRECTION    : 'correction',
  SUMMARY_LOAD  : 'summary-loading',
  RESULTS       : 'results',
  CHAR_SELECT   : 'char-select',
};

// ── Waveform animation ─────────────────────────────────────────
function WaveformBars() {
  return (
    <div className="waveform">
      <span /><span /><span /><span /><span />
    </div>
  );
}

function SmallBtn({ children, onClick, active, color, disabled }) {
  return (
    <button onClick={onClick} disabled={disabled} style={{
      background: active ? (color || T.purple) + '22' : T.card3,
      border: `1px solid ${active ? (color || T.purple) + '55' : T.border}`,
      borderRadius: 8, padding: '5px 10px',
      color: active ? (color || T.purple) : T.muted,
      fontSize: 11, fontWeight: 600, cursor: disabled ? 'default' : 'pointer',
      opacity: disabled ? 0.5 : 1,
    }}>
      {children}
    </button>
  );
}


// ── Animated skill bar (Pronunciación/Gramática/Fluidez/Naturalidad) ──
function SkillBar({ label, value, color }) {
  const [grown, setGrown] = useState(false);
  useEffect(() => {
    const raf = requestAnimationFrame(() => setGrown(true));
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div style={{ marginBottom: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 3 }}>
        <span style={{ color: T.muted, fontWeight: 600 }}>{label}</span>
        <span style={{ color, fontWeight: 800 }}>{value}%</span>
      </div>
      <div style={{ height: 6, background: T.border, borderRadius: 4, overflow: 'hidden' }}>
        <div style={{
          width: grown ? `${value}%` : '0%', height: '100%',
          background: `linear-gradient(90deg,${color}cc,${color})`,
          borderRadius: 4, transition: 'width .7s cubic-bezier(0.34,1.56,0.64,1)',
        }} />
      </div>
    </div>
  );
}

// ── Premium per-turn feedback card ─────────────────────────────
const FeedbackCard = memo(function FeedbackCard({ data: d, mode }) {
  const scoreColor = d.score >= 80 ? T.green : d.score >= 65 ? T.amber : T.rose;
  const headline = d.score >= 88 ? 'Excelente' : d.score >= 72 ? 'Muy bien' : 'Casi perfecto';
  const headlineEmoji = d.score >= 88 ? '🌟' : d.score >= 72 ? '👍' : '💪';
  const s = d.scores || {};
  const skillRows = [
    s.pronunciation != null && { label: 'Pronunciación', value: s.pronunciation, color: T.blueLight },
    s.grammar != null && { label: 'Gramática', value: s.grammar, color: T.purple },
    s.fluency != null && { label: 'Fluidez', value: s.fluency, color: T.green },
    s.naturalness != null && { label: 'Naturalidad', value: s.naturalness, color: T.amber },
  ].filter(Boolean);

  return (
    <div style={{
      background: `linear-gradient(135deg,${scoreColor}0f,${T.card}f2)`,
      border: `1px solid ${scoreColor}44`, borderRadius: 22, padding: '16px 18px',
      animation: 'bubbleInLeft .3s cubic-bezier(0.34,1.3,0.64,1) both',
    }}>
      {/* Headline row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 20 }}>{headlineEmoji}</span>
          <span style={{ fontWeight: 900, fontSize: 15, color: scoreColor }}>{headline}</span>
        </div>
        {d.score && (
          <div style={{ background: scoreColor + '22', border: `1px solid ${scoreColor}55`,
            borderRadius: 20, padding: '3px 10px', fontSize: 11, fontWeight: 800, color: scoreColor }}>
            {d.score}/100
          </div>
        )}
      </div>

      {/* Animated skill bars */}
      {skillRows.length > 0 && (
        <div style={{ marginBottom: 10 }}>
          {skillRows.map(row => <SkillBar key={row.label} {...row} />)}
        </div>
      )}

      {/* Good */}
      {d.good && (
        <div style={{ fontSize: 12, color: T.green, lineHeight: 1.5, marginBottom: d.hasError ? 8 : 0 }}>
          ✅ {d.good}
        </div>
      )}

      {/* Error explanation */}
      {d.hasError && d.improve && (
        <div style={{ fontSize: 13, color: T.textSoft, lineHeight: 1.5, marginBottom: 6 }}>
          {d.improve}
        </div>
      )}

      {d.hasError && d.errorExplanation && (
        <div style={{ fontSize: 12, color: T.muted, lineHeight: 1.5, marginBottom: 6,
          background: T.card3, borderRadius: 10, padding: '6px 10px' }}>
          ℹ️ {d.errorExplanation}
        </div>
      )}

      {/* Natural alternative */}
      {d.hasError && d.natural && (
        <div style={{ background: T.amber + '15', border: `1px solid ${T.amber}33`,
          borderRadius: 12, padding: '8px 12px', marginBottom: 6 }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: T.amber, marginBottom: 3 }}>MEJOR FORMA</div>
          <div style={{ fontSize: 13, color: T.text, fontWeight: 700 }}>"{d.natural}"</div>
        </div>
      )}

      {/* Writing mode alternatives */}
      {mode === 'writing' && d.alternatives?.length > 0 && (
        <div style={{ marginTop: 10 }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: T.muted, marginBottom: 6, letterSpacing: 0.5 }}>
            TAMBIÉN PUEDES DECIR
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {d.alternatives.map((alt, i) => {
              const altColors = [T.blueLight, T.green, T.purple];
              const c = altColors[i] || T.purple;
              return (
                <div key={alt.style} style={{
                  background: `${c}10`, border: `1px solid ${c}30`,
                  borderRadius: 10, padding: '8px 10px',
                }}>
                  <div style={{ fontSize: 9, fontWeight: 800, color: c, marginBottom: 2, letterSpacing: 0.4 }}>
                    {alt.label?.toUpperCase()}
                  </div>
                  <div style={{ fontSize: 12, color: T.text, fontWeight: 600 }}>"{alt.text}"</div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Pronunciation note */}
      {d.pronunciationNote && (
        <div style={{ fontSize: 11, color: T.blueLight, lineHeight: 1.4, marginTop: 4,
          display: 'flex', gap: 5, alignItems: 'flex-start' }}>
          <span style={{ flexShrink: 0 }}>🔊</span>
          <span>{d.pronunciationNote}</span>
        </div>
      )}
    </div>
  );
});

// ── AI Message Bubble (audio mode) ────────────────────────────
const aiBubble = {
  background: 'linear-gradient(180deg,rgba(26,45,74,.96),rgba(18,32,54,.96))',
  borderTop: '1px solid rgba(255,255,255,.08)', borderRight: '1px solid rgba(255,255,255,.08)',
  borderBottom: '1px solid rgba(255,255,255,.08)', borderLeft: '3px solid rgba(124,58,237,.4)',
  borderRadius: '8px 22px 22px 22px', padding: '14px 17px',
  maxWidth: '86%', alignSelf: 'flex-start', fontSize: 14, lineHeight: 1.5,
  boxShadow: '0 4px 16px rgba(0,0,0,.22)',
  transformOrigin: 'top left',
  animation: 'bubbleInLeft .28s cubic-bezier(0.34,1.4,0.64,1) both',
};
const userBubble = {
  background: 'linear-gradient(135deg,#7c4dff,#5b4fe8)', color: '#fff',
  borderRadius: '22px 22px 8px 22px', padding: '14px 17px',
  maxWidth: '86%', alignSelf: 'flex-end', fontSize: 14, lineHeight: 1.5,
  boxShadow: '0 4px 18px rgba(124,77,255,.32)',
  transformOrigin: 'top right',
  animation: 'bubbleInRight .28s cubic-bezier(0.34,1.4,0.64,1) both',
};
const formatTime = (ts) => new Date(ts || Date.now()).toLocaleTimeString('es-US', { hour: 'numeric', minute: '2-digit' });

// Callback props are stable top-level useCallbacks (see call site) so memo()
// actually skips re-rendering bubbles unrelated to whichever message changed.
const AudioMsgCard = memo(function AudioMsgCard({ msg, persona, onReplay, onToggleTranscript, onTranslate, onHelpMe, translating, hideHelp }) {
  const { audioState } = msg;

  if (audioState === 'loading') {
    return (
      <div style={aiBubble}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: T.muted, fontSize: 13 }}>
          <span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>⏳</span>
          Preparando audio...
        </div>
      </div>
    );
  }

  if (audioState === 'playing') {
    return (
      <div style={{ ...aiBubble, borderTop: `1px solid ${T.green}44`, borderRight: `1px solid ${T.green}44`, borderBottom: `1px solid ${T.green}44`, borderLeft: `3px solid ${T.green}` }}>
        <div style={{ fontSize: 12, color: T.green, fontWeight: 700, marginBottom: 6 }}>
          🔊 {persona.name} está hablando...
        </div>
        <WaveformBars />
      </div>
    );
  }

  return (
    <div style={aiBubble}>
      <div style={{ fontSize: 12, color: T.muted, marginBottom: 6 }}>🎧 {persona.name}</div>

      {audioState === 'blocked' && (
        <button onClick={() => onReplay(msg)} style={{
          background: T.g1, border: 'none', borderRadius: 10,
          padding: '8px 16px', color: '#fff', fontWeight: 700,
          fontSize: 13, cursor: 'pointer', marginBottom: 8,
        }}>
          ▶ Escuchar
        </button>
      )}

      {msg.showTranscript && (
        <div style={{ fontSize: 14, lineHeight: 1.5, marginBottom: 8 }}>{msg.content}</div>
      )}
      {msg.translation && (
        <div style={{ fontSize: 12, color: T.textSoft, fontStyle: 'italic',
          background: T.card3, borderRadius: 8, padding: '5px 8px', marginBottom: 8 }}>
          🇪🇸 {msg.translation}
        </div>
      )}

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
        {audioState === 'done' && <SmallBtn onClick={() => onReplay(msg)}>🔊 Repetir</SmallBtn>}
        <SmallBtn onClick={() => onToggleTranscript(msg.id, msg.showTranscript)} active={msg.showTranscript}>
          {msg.showTranscript ? '🙈 Ocultar' : '👁 Transcripción'}
        </SmallBtn>
        {!hideHelp && (
          <>
            <SmallBtn onClick={() => onTranslate(msg.id, msg.content)} active={Boolean(msg.translation)}>
              {translating ? '...' : msg.translation ? '🌐 Ocultar' : '🇪🇸 Traducir'}
            </SmallBtn>
            <SmallBtn onClick={() => onHelpMe(msg.id, msg.content)} color={T.rose}>🆘 Ayúdame</SmallBtn>
          </>
        )}
      </div>
    </div>
  );
});

// ── "¿Qué puedo decir?" — 3-level suggest panel ───────────────
function SuggestPanel({ loading, data, voiceName, level, onClose, onUseAnswer }) {
  const [helpLevel, setHelpLevel] = useState(1);
  const [practiceState, setPracticeState] = useState(null);
  // practiceState: null | { text, listening, spoken, result }
  const listenCtrlRef = useRef(null);
  const audioCtrlRef  = useRef(null);

  const stopPractice = () => {
    listenCtrlRef.current?.stop();
    listenCtrlRef.current = null;
    setPracticeState(null);
  };

  const handleListen = (text) => {
    audioCtrlRef.current?.stop();
    playCharacterVoice(text, { voice: voiceName, speed: 0.88 })
      .then(ctrl => { audioCtrlRef.current = ctrl; });
  };

  const handlePractice = async (suggestion) => {
    if (practiceState?.text === suggestion.text) { stopPractice(); return; }
    setPracticeState({ text: suggestion.text, listening: true, spoken: null, result: null });

    listenCtrlRef.current = startListening({
      onFinal: async (spoken) => {
        listenCtrlRef.current = null;
        setPracticeState(prev => ({ ...prev, listening: false, spoken }));
        try {
          const result = await aiApi.correction({
            userText: spoken,
            scenario: `Práctica: "${suggestion.text}"`,
            level: level || 'A2',
            inputType: 'voice',
          });
          setPracticeState(prev => ({ ...prev, result }));
        } catch {
          setPracticeState(prev => ({ ...prev, result: null }));
        }
      },
      onEnd: () => setPracticeState(prev => prev ? { ...prev, listening: false } : null),
      onError: () => stopPractice(),
    });
  };

  const diffBadge = { easy: { bg: T.green + '22', color: T.green, label: 'Fácil' },
    medium: { bg: T.amber + '22', color: T.amber, label: 'Medio' },
    hard:   { bg: T.rose + '22',  color: T.rose,  label: 'Difícil' } };

  return (
    <>
      {/* Backdrop */}
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 40,
        background: 'rgba(0,0,0,0.5)' }} />

      {/* Panel */}
      <div style={{ position: 'fixed', bottom: 0, left: '50%', transform: 'translateX(-50%)',
        width: '100%', maxWidth: 440, zIndex: 50,
        background: T.card, borderRadius: '20px 20px 0 0',
        padding: '0 0 max(20px, env(safe-area-inset-bottom))',
        maxHeight: '85vh', overflowY: 'auto',
        boxShadow: '0 -8px 40px rgba(0,0,0,0.5)',
      }}>

        {/* Handle */}
        <div style={{ display: 'flex', justifyContent: 'center', padding: '12px 0 4px' }}>
          <div style={{ width: 40, height: 4, borderRadius: 2, background: T.border }} />
        </div>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '8px 20px 12px' }}>
          <div>
            <div style={{ fontWeight: 900, fontSize: 17 }}>💬 ¿Qué puedo decir?</div>
            <div style={{ fontSize: 11, color: T.muted, marginTop: 2 }}>Ayuda progresiva — úsala cuando la necesites</div>
          </div>
          <button onClick={onClose} style={{ background: T.card3, border: `1px solid ${T.border}`,
            borderRadius: 8, padding: '5px 10px', color: T.muted, fontSize: 12, cursor: 'pointer' }}>
            Cerrar
          </button>
        </div>

        {/* Loading */}
        {loading && (
          <div style={{ textAlign: 'center', padding: '40px 20px' }}>
            <div style={{ fontSize: 36, animation: 'spin 1.5s linear infinite' }}>⏳</div>
            <div style={{ color: T.muted, fontSize: 13, marginTop: 12 }}>Generando sugerencias...</div>
          </div>
        )}

        {!loading && data && (
          <div style={{ padding: '0 16px 16px' }}>

            {/* ── Nivel 1: Pista suave ── */}
            <div style={{ background: T.purple + '12', border: `1px solid ${T.purple}33`,
              borderRadius: 14, padding: '14px 16px', marginBottom: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <span style={{ fontSize: 18 }}>💡</span>
                <span style={{ fontWeight: 800, fontSize: 13, color: T.purpleLight }}>PISTA SUAVE</span>
                <span style={{ background: T.purple + '22', borderRadius: 6, padding: '2px 7px',
                  fontSize: 10, color: T.purpleLight, fontWeight: 700 }}>Nivel 1</span>
              </div>
              <div style={{ fontSize: 14, lineHeight: 1.6, color: T.textSoft }}>{data.softHint}</div>
            </div>

            {/* ── Nivel 2: Patrón guiado ── */}
            {helpLevel >= 2 ? (
              <div style={{ background: T.amber + '12', border: `1px solid ${T.amber}33`,
                borderRadius: 14, padding: '14px 16px', marginBottom: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <span style={{ fontSize: 18 }}>📝</span>
                  <span style={{ fontWeight: 800, fontSize: 13, color: T.amber }}>RESPUESTA GUIADA</span>
                  <span style={{ background: T.amber + '22', borderRadius: 6, padding: '2px 7px',
                    fontSize: 10, color: T.amber, fontWeight: 700 }}>Nivel 2</span>
                </div>
                <div style={{ fontFamily: 'monospace', fontSize: 15, letterSpacing: 0.3,
                  color: T.text, lineHeight: 1.6 }}>
                  {data.guidedPattern}
                </div>
              </div>
            ) : (
              <button onClick={() => setHelpLevel(2)} style={{
                width: '100%', background: T.card3, border: `1px dashed ${T.amber}55`,
                borderRadius: 14, padding: '12px 16px', cursor: 'pointer', marginBottom: 10,
                color: T.amber, fontWeight: 700, fontSize: 13, textAlign: 'center',
              }}>
                📝 Ver respuesta guiada (Nivel 2)
              </button>
            )}

            {/* ── Nivel 3: Sugerencias completas ── */}
            {helpLevel >= 3 ? (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                  <span style={{ fontSize: 18 }}>✨</span>
                  <span style={{ fontWeight: 800, fontSize: 13, color: T.green }}>RESPUESTAS SUGERIDAS</span>
                  <span style={{ background: T.green + '22', borderRadius: 6, padding: '2px 7px',
                    fontSize: 10, color: T.green, fontWeight: 700 }}>Nivel 3</span>
                </div>

                {(data.suggestions || []).map((s, i) => {
                  const badge = diffBadge[s.difficulty] || diffBadge.medium;
                  const isPracticing = practiceState?.text === s.text;
                  return (
                    <div key={i} style={{ background: T.card2, border: `1px solid ${T.border}`,
                      borderRadius: 14, padding: '12px 14px', marginBottom: 10 }}>

                      {/* Suggestion text + difficulty */}
                      <div style={{ display: 'flex', alignItems: 'flex-start',
                        justifyContent: 'space-between', gap: 8, marginBottom: 4 }}>
                        <div style={{ fontSize: 15, fontWeight: 700, lineHeight: 1.4, flex: 1 }}>
                          "{s.text}"
                        </div>
                        <div style={{ background: badge.bg, color: badge.color,
                          borderRadius: 6, padding: '2px 7px', fontSize: 10, fontWeight: 700,
                          flexShrink: 0 }}>
                          {badge.label}
                        </div>
                      </div>

                      {/* Translation */}
                      <div style={{ fontSize: 12, color: T.muted, fontStyle: 'italic',
                        marginBottom: 10 }}>
                        {s.translation}
                      </div>

                      {/* Practice feedback */}
                      {isPracticing && practiceState.spoken && (
                        <div style={{ background: practiceState.result?.hasError ? T.rose + '15' : T.green + '15',
                          border: `1px solid ${practiceState.result?.hasError ? T.rose + '44' : T.green + '44'}`,
                          borderRadius: 10, padding: '8px 12px', marginBottom: 10, fontSize: 12 }}>
                          <div style={{ color: T.muted, marginBottom: 3 }}>Dijiste: "{practiceState.spoken}"</div>
                          {practiceState.result ? (
                            <>
                              {practiceState.result.good && <div style={{ color: T.green }}>✅ {practiceState.result.good}</div>}
                              {practiceState.result.hasError && practiceState.result.improve && (
                                <div style={{ color: T.amber, marginTop: 3 }}>📌 {practiceState.result.improve}</div>
                              )}
                            </>
                          ) : (
                            <div style={{ color: T.muted }}>⏳ Analizando...</div>
                          )}
                        </div>
                      )}

                      {/* Action buttons */}
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button onClick={() => handleListen(s.text)} style={{
                          background: T.card3, border: `1px solid ${T.border}`,
                          borderRadius: 8, padding: '5px 10px', cursor: 'pointer',
                          fontSize: 11, fontWeight: 600, color: T.text,
                        }}>
                          🔊 Escuchar
                        </button>
                        {CAN_LISTEN && (
                          <button onClick={() => handlePractice(s)} style={{
                            background: isPracticing && practiceState?.listening ? T.rose + '22' : T.card3,
                            border: `1px solid ${isPracticing && practiceState?.listening ? T.rose : T.border}`,
                            borderRadius: 8, padding: '5px 10px', cursor: 'pointer',
                            fontSize: 11, fontWeight: 600,
                            color: isPracticing && practiceState?.listening ? T.rose : T.text,
                          }}>
                            {isPracticing && practiceState?.listening ? '⏹ Detener' : '🎤 Practicar'}
                          </button>
                        )}
                        <button onClick={() => { onUseAnswer(s.text); onClose(); }} style={{
                          background: T.purple + '22', border: `1px solid ${T.purple}55`,
                          borderRadius: 8, padding: '5px 10px', cursor: 'pointer',
                          fontSize: 11, fontWeight: 700, color: T.purpleLight,
                        }}>
                          ✍️ Usar esta
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <button onClick={() => setHelpLevel(3)} style={{
                width: '100%', background: T.card3, border: `1px dashed ${T.green}55`,
                borderRadius: 14, padding: '12px 16px', cursor: 'pointer',
                color: T.green, fontWeight: 700, fontSize: 13, textAlign: 'center',
              }}>
                ✨ Ver respuestas sugeridas (Nivel 3)
              </button>
            )}

            {/* Disclaimer */}
            <div style={{ textAlign: 'center', marginTop: 8, fontSize: 11, color: T.muted, lineHeight: 1.5 }}>
              Usar ayuda reduce ligeramente el score.<br/>
              <span style={{ color: T.purpleLight }}>¡Lo importante es practicar!</span>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

// ── "🆘 Ayúdame" panel ────────────────────────────────────────
function HelpMePanel({ loading, data, voiceName, level, onClose, onUseAnswer, onContinue }) {
  const [practiceState, setPracticeState] = useState(null);
  const listenCtrlRef = useRef(null);
  const audioCtrlRef  = useRef(null);

  const stopPractice = () => {
    listenCtrlRef.current?.stop();
    listenCtrlRef.current = null;
    setPracticeState(null);
  };

  const handleListen = (text) => {
    audioCtrlRef.current?.stop();
    playCharacterVoice(text, { voice: voiceName, speed: 0.88 })
      .then(ctrl => { audioCtrlRef.current = ctrl; });
  };

  const handlePractice = async (reply) => {
    if (practiceState?.text === reply.text) { stopPractice(); return; }
    setPracticeState({ text: reply.text, listening: true, spoken: null, result: null });

    listenCtrlRef.current = startListening({
      onFinal: async (spoken) => {
        listenCtrlRef.current = null;
        setPracticeState(prev => ({ ...prev, listening: false, spoken }));
        try {
          const result = await aiApi.correction({
            userText: spoken,
            scenario: `Practice: "${reply.text}"`,
            level: level || 'A2',
            inputType: 'voice',
          });
          setPracticeState(prev => ({ ...prev, result }));
        } catch {
          setPracticeState(prev => ({ ...prev, result: null }));
        }
      },
      onEnd: () => setPracticeState(prev => prev ? { ...prev, listening: false } : null),
      onError: () => stopPractice(),
    });
  };

  const levelColors = {
    easy:         { bg: T.green + '18',      border: T.green + '40',      color: T.green,      label: '🟢 Fácil' },
    natural:      { bg: T.blueLight + '18',  border: T.blueLight + '40',  color: T.blueLight,  label: '💬 Natural' },
    professional: { bg: T.amber + '18',      border: T.amber + '40',      color: T.amber,      label: '👔 Profesional' },
  };

  return (
    <>
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 40, background: 'rgba(0,0,0,0.65)' }} />

      <div style={{
        position: 'fixed', bottom: 0, left: '50%', transform: 'translateX(-50%)',
        width: '100%', maxWidth: 440, zIndex: 50,
        background: 'linear-gradient(180deg,#0e1628 0%,#080d18 100%)',
        border: '1px solid rgba(124,58,237,0.45)',
        borderBottom: 'none',
        borderRadius: '20px 20px 0 0',
        padding: '0 0 max(20px,env(safe-area-inset-bottom))',
        maxHeight: '88vh', overflowY: 'auto',
        boxShadow: '0 -8px 48px rgba(124,58,237,0.28)',
      }}>

        {/* Handle */}
        <div style={{ display: 'flex', justifyContent: 'center', padding: '12px 0 4px' }}>
          <div style={{ width: 40, height: 4, borderRadius: 2, background: 'rgba(124,58,237,0.4)' }} />
        </div>

        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '8px 20px 14px',
          borderBottom: '1px solid rgba(124,58,237,0.2)',
          marginBottom: 16,
        }}>
          <div>
            <div style={{ fontWeight: 900, fontSize: 17 }}>🆘 Ayúdame</div>
            <div style={{ fontSize: 11, color: T.muted, marginTop: 2 }}>Explicación automática de lo que dijo</div>
          </div>
          <button onClick={onClose} style={{
            background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)',
            borderRadius: 8, padding: '5px 10px', color: T.muted, fontSize: 12, cursor: 'pointer',
          }}>Cerrar</button>
        </div>

        {/* Loading */}
        {loading && (
          <div style={{ textAlign: 'center', padding: '44px 20px' }}>
            <div style={{ fontSize: 40, animation: 'spin 1.5s linear infinite', marginBottom: 14 }}>⏳</div>
            <div style={{ color: T.muted, fontSize: 13 }}>Analizando lo que dijo...</div>
          </div>
        )}

        {!loading && data && (
          <div style={{ padding: '0 16px 16px' }}>

            {/* A. Meaning */}
            <div style={{
              background: 'rgba(124,58,237,0.12)',
              border: '1px solid rgba(124,58,237,0.3)',
              borderRadius: 14, padding: '14px 16px', marginBottom: 12,
            }}>
              <div style={{ fontWeight: 800, fontSize: 10, color: T.purpleLight, marginBottom: 8, letterSpacing: 1.2 }}>
                A. QUÉ QUISO DECIR
              </div>
              <div style={{ fontSize: 14, lineHeight: 1.65, color: T.text }}>
                {data.meaning}
              </div>
            </div>

            {/* B. Keywords */}
            {data.keywords?.length > 0 && (
              <div style={{
                background: 'rgba(14,165,233,0.1)',
                border: '1px solid rgba(14,165,233,0.25)',
                borderRadius: 14, padding: '14px 16px', marginBottom: 12,
              }}>
                <div style={{ fontWeight: 800, fontSize: 10, color: T.blueLight, marginBottom: 8, letterSpacing: 1.2 }}>
                  B. PALABRAS CLAVE
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  {data.keywords.map((kw, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'baseline', gap: 6, fontSize: 13 }}>
                      <span style={{ fontWeight: 700, color: T.blueLight }}>"{kw.word}"</span>
                      <span style={{ color: 'rgba(255,255,255,0.3)' }}>→</span>
                      <span style={{ color: T.textSoft }}>{kw.meaning}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* C. Suggested replies */}
            <div style={{ fontWeight: 800, fontSize: 10, color: T.muted, marginBottom: 10, letterSpacing: 1.2 }}>
              C. CÓMO PUEDES RESPONDER
            </div>
            {(data.suggestedReplies || []).map((reply, i) => {
              const lc = levelColors[reply.level] || levelColors.natural;
              const isPracticing = practiceState?.text === reply.text;
              return (
                <div key={i} style={{
                  background: lc.bg, border: `1px solid ${lc.border}`,
                  borderRadius: 14, padding: '12px 14px', marginBottom: 10,
                }}>
                  <div style={{ fontSize: 10, fontWeight: 700, color: lc.color, marginBottom: 6 }}>
                    {lc.label}
                  </div>
                  <div style={{ fontSize: 15, fontWeight: 700, lineHeight: 1.4, marginBottom: 3 }}>
                    "{reply.text}"
                  </div>
                  <div style={{ fontSize: 12, color: T.muted, fontStyle: 'italic', marginBottom: 10 }}>
                    {reply.translation}
                  </div>

                  {isPracticing && practiceState.spoken && (
                    <div style={{
                      background: practiceState.result?.hasError ? T.rose + '15' : T.green + '15',
                      border: `1px solid ${practiceState.result?.hasError ? T.rose + '44' : T.green + '44'}`,
                      borderRadius: 10, padding: '8px 12px', marginBottom: 8, fontSize: 12,
                    }}>
                      <div style={{ color: T.muted, marginBottom: 3 }}>Dijiste: "{practiceState.spoken}"</div>
                      {practiceState.result ? (
                        <>
                          {practiceState.result.good && <div style={{ color: T.green }}>✅ {practiceState.result.good}</div>}
                          {practiceState.result.hasError && practiceState.result.improve && (
                            <div style={{ color: T.amber, marginTop: 3 }}>📌 {practiceState.result.improve}</div>
                          )}
                        </>
                      ) : (
                        <div style={{ color: T.muted }}>⏳ Analizando...</div>
                      )}
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button onClick={() => handleListen(reply.text)} style={{
                      background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: 8, padding: '5px 10px', cursor: 'pointer',
                      fontSize: 11, fontWeight: 600, color: T.textSoft,
                    }}>🔊 Escuchar</button>
                    {CAN_LISTEN && (
                      <button onClick={() => handlePractice(reply)} style={{
                        background: isPracticing && practiceState?.listening ? T.rose + '22' : 'rgba(255,255,255,0.06)',
                        border: `1px solid ${isPracticing && practiceState?.listening ? T.rose : 'rgba(255,255,255,0.12)'}`,
                        borderRadius: 8, padding: '5px 10px', cursor: 'pointer',
                        fontSize: 11, fontWeight: 600,
                        color: isPracticing && practiceState?.listening ? T.rose : T.textSoft,
                      }}>
                        {isPracticing && practiceState?.listening ? '⏹ Detener' : '🎤 Practicar'}
                      </button>
                    )}
                    <button onClick={() => { onUseAnswer(reply.text); onClose(); }} style={{
                      background: 'rgba(124,58,237,0.22)', border: '1px solid rgba(124,58,237,0.45)',
                      borderRadius: 8, padding: '5px 10px', cursor: 'pointer',
                      fontSize: 11, fontWeight: 700, color: T.purpleLight,
                    }}>✍️ Usar</button>
                  </div>
                </div>
              );
            })}

            {/* Teacher tip */}
            {data.teacherTip && (
              <div style={{
                background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.25)',
                borderRadius: 12, padding: '10px 14px', marginBottom: 14,
              }}>
                <div style={{ fontSize: 12, color: T.green, lineHeight: 1.55 }}>
                  👩‍🏫 {data.teacherTip}
                </div>
              </div>
            )}

            {/* E. Continue */}
            <button onClick={() => { onContinue(); onClose(); }} style={{
              width: '100%',
              background: 'linear-gradient(135deg,rgba(124,58,237,0.32),rgba(79,70,229,0.32))',
              border: '1px solid rgba(124,58,237,0.55)',
              borderRadius: 14, padding: '14px 20px',
              color: '#fff', fontWeight: 800, fontSize: 15,
              cursor: 'pointer', display: 'flex', alignItems: 'center',
              justifyContent: 'center', gap: 8,
            }}>
              ✅ Ya entendí, continuar
            </button>
          </div>
        )}
      </div>
    </>
  );
}

// ── 💡 Coach Panel ─────────────────────────────────────────────
function CoachPanel({ loading, data, voiceName, onClose, onUseAnswer }) {
  const [activeLevel, setActiveLevel] = useState('natural');
  const [listening, setListening] = useState(false);
  const [spokenResult, setSpokenResult] = useState(null);
  const listenRef = useRef(null);
  const audioRef  = useRef(null);

  const levels = [
    { key: 'easy',     label: '🟢 Fácil',    color: T.green },
    { key: 'natural',  label: '💬 Natural',   color: T.blueLight },
    { key: 'advanced', label: '🚀 Avanzado',  color: T.amber },
  ];

  const activeText = data?.whatToSay?.[activeLevel] || '';

  const handleListen = (text) => {
    audioRef.current?.stop();
    playCharacterVoice(text, { voice: voiceName, speed: 0.9 })
      .then(ctrl => { audioRef.current = ctrl; });
  };

  const handlePractice = () => {
    if (listening) {
      listenRef.current?.stop();
      setListening(false);
      return;
    }
    setSpokenResult(null);
    setListening(true);
    listenRef.current = startListening({
      onFinal: async (spoken) => {
        setListening(false);
        setSpokenResult({ spoken, loading: true });
        try {
          const r = await aiApi.correction({ userText: spoken, scenario: `Practice: "${activeText}"`, level: 'A2', inputType: 'voice' });
          setSpokenResult({ spoken, good: r.good, hasError: r.hasError, improve: r.improve, score: r.score });
        } catch {
          setSpokenResult({ spoken, good: 'Intento registrado.', hasError: false });
        }
      },
      onEnd: () => setListening(false),
      onError: () => setListening(false),
    });
  };

  const mentor = CHARACTERS['Emily'];

  return (
    <>
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 40, background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(3px)' }} />
      <div style={{
        position: 'fixed', bottom: 0, left: '50%', transform: 'translateX(-50%)',
        width: '100%', maxWidth: 440, zIndex: 50,
        background: 'linear-gradient(180deg,#0a1020 0%,#060c18 100%)',
        border: '1px solid rgba(96,165,250,0.4)', borderBottom: 'none',
        borderRadius: '26px 26px 0 0',
        padding: '0 0 max(20px,env(safe-area-inset-bottom))',
        maxHeight: '90vh', overflowY: 'auto',
        boxShadow: '0 -8px 60px rgba(59,130,246,0.25)',
        animation: 'slideUp 0.3s cubic-bezier(0.32,0.9,0.44,1)',
      }}>
        {/* Handle */}
        <div style={{ display: 'flex', justifyContent: 'center', padding: '12px 0 4px' }}>
          <div style={{ width: 40, height: 4, borderRadius: 2, background: 'rgba(96,165,250,0.35)' }} />
        </div>

        {/* Mentor header — photo + name, not a generic popup title */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 20px 16px', borderBottom: '1px solid rgba(96,165,250,0.15)', marginBottom: 16 }}>
          <TeacherAvatar photo={mentor.photo} emoji={mentor.emoji} size={48} color={T.blueLight} online />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 900, fontSize: 16 }}>Emily</div>
            <div style={{ fontSize: 11, color: T.muted, marginTop: 1 }}>Tu Coach IA · te está escuchando</div>
          </div>
          <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, padding: '5px 10px', color: T.muted, fontSize: 12, cursor: 'pointer', flexShrink: 0 }}>Cerrar</button>
        </div>

        {loading && (
          <div style={{ textAlign: 'center', padding: '50px 20px' }}>
            <TeacherAvatar photo={mentor.photo} emoji={mentor.emoji} size={56} speaking color={T.blueLight} />
            <div style={{ color: T.muted, fontSize: 13, marginTop: 14 }}>Emily está pensando en el mejor consejo para ti...</div>
          </div>
        )}

        {!loading && data && (
          <div style={{ padding: '0 16px 16px' }}>

            {/* Consejo */}
            {data.whyItWorks && (
              <div style={{ background: 'rgba(124,58,237,0.1)', border: '1px solid rgba(124,58,237,0.25)', borderRadius: 16, padding: '14px 16px', marginBottom: 12 }}>
                <div style={{ fontWeight: 800, fontSize: 10, color: T.purpleLight, marginBottom: 8, letterSpacing: 1.2 }}>💜 CONSEJO DE EMILY</div>
                <div style={{ fontSize: 14, lineHeight: 1.6, color: T.text }}>{data.whyItWorks}</div>
              </div>
            )}

            {/* Qué mejorar */}
            {data.avoidThis && (
              <div style={{ background: 'rgba(244,63,94,0.1)', border: '1px solid rgba(244,63,94,0.25)', borderRadius: 16, padding: '14px 16px', marginBottom: 12 }}>
                <div style={{ fontWeight: 800, fontSize: 10, color: T.rose, marginBottom: 8, letterSpacing: 1.2 }}>⚠️ QUÉ MEJORAR</div>
                <div style={{ fontSize: 13, lineHeight: 1.6, color: T.textSoft }}>{data.avoidThis}</div>
              </div>
            )}

            {/* Ejemplo — level tabs */}
            <div style={{ background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.25)', borderRadius: 16, padding: '14px 16px', marginBottom: 12 }}>
              <div style={{ fontWeight: 800, fontSize: 10, color: T.blueLight, marginBottom: 10, letterSpacing: 1.2 }}>💬 EJEMPLO — QUÉ DECIR AHORA</div>
              <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
                {levels.map(l => (
                  <button key={l.key} onClick={() => { setActiveLevel(l.key); setSpokenResult(null); }} style={{
                    flex: 1, background: activeLevel === l.key ? l.color + '25' : 'transparent',
                    border: `1px solid ${activeLevel === l.key ? l.color + '66' : T.border}`,
                    borderRadius: 8, padding: '5px 4px', color: activeLevel === l.key ? l.color : T.muted,
                    fontSize: 10, fontWeight: 700, cursor: 'pointer', transition: 'all .2s',
                  }}>{l.label}</button>
                ))}
              </div>
              {activeText && (
                <>
                  <div style={{ fontSize: 17, fontWeight: 800, lineHeight: 1.4, marginBottom: 4, color: T.text, animation: 'screenFadeIn .2s ease both' }}>
                    "{activeText}"
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                    <button onClick={() => handleListen(activeText)} style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 8, padding: '5px 10px', color: T.textSoft, fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>🔊 Escuchar</button>
                    {CAN_LISTEN && (
                      <button onClick={handlePractice} style={{ background: listening ? T.rose + '22' : 'rgba(255,255,255,0.06)', border: `1px solid ${listening ? T.rose : 'rgba(255,255,255,0.12)'}`, borderRadius: 8, padding: '5px 10px', color: listening ? T.rose : T.textSoft, fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>
                        {listening ? '⏹ Detener' : '🎤 Practicar'}
                      </button>
                    )}
                    <button onClick={() => { onUseAnswer(activeText); onClose(); }} style={{ background: 'rgba(59,130,246,0.22)', border: '1px solid rgba(59,130,246,0.45)', borderRadius: 8, padding: '5px 10px', color: T.blueLight, fontSize: 11, fontWeight: 700, cursor: 'pointer' }}>✍️ Usar esta</button>
                  </div>
                  {spokenResult && (
                    <div style={{ background: spokenResult.hasError ? T.rose + '15' : T.green + '15', border: `1px solid ${spokenResult.hasError ? T.rose + '44' : T.green + '44'}`, borderRadius: 10, padding: '8px 12px', marginTop: 8, fontSize: 12, animation: 'screenFadeIn .2s ease both' }}>
                      {spokenResult.loading ? <div style={{ color: T.muted }}>⏳ Analizando...</div> : (
                        <>
                          <div style={{ color: T.muted, marginBottom: 4 }}>Dijiste: "{spokenResult.spoken}"</div>
                          {spokenResult.good && <div style={{ color: T.green }}>✅ {spokenResult.good}</div>}
                          {spokenResult.hasError && spokenResult.improve && <div style={{ color: T.amber, marginTop: 3 }}>📌 {spokenResult.improve}</div>}
                          {spokenResult.score && <div style={{ color: T.purpleLight, marginTop: 3, fontWeight: 700 }}>Score: {spokenResult.score}/100</div>}
                        </>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Pronunciation tip */}
            {data.pronunciationTip && (
              <div style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 14, padding: '12px 14px', marginBottom: 10 }}>
                <div style={{ fontWeight: 800, fontSize: 10, color: T.amber, marginBottom: 6, letterSpacing: 1.2 }}>🔊 PRONUNCIACIÓN</div>
                <div style={{ fontSize: 13, lineHeight: 1.6, color: T.textSoft }}>{data.pronunciationTip}</div>
              </div>
            )}

            {/* Key vocabulary */}
            {data.keyVocabulary?.length > 0 && (
              <div style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.22)', borderRadius: 14, padding: '12px 14px', marginBottom: 10 }}>
                <div style={{ fontWeight: 800, fontSize: 10, color: T.green, marginBottom: 8, letterSpacing: 1.2 }}>📚 VOCABULARIO CLAVE</div>
                {data.keyVocabulary.map((kv, i) => (
                  <div key={i} style={{ marginBottom: i < data.keyVocabulary.length - 1 ? 8 : 0 }}>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, fontSize: 13 }}>
                      <span style={{ fontWeight: 800, color: T.green }}>"{kv.word}"</span>
                      <span style={{ color: T.muted }}>→</span>
                      <span style={{ color: T.textSoft }}>{kv.meaning}</span>
                    </div>
                    {kv.example && <div style={{ fontSize: 12, color: T.muted, fontStyle: 'italic', marginTop: 2, marginLeft: 4 }}>Ej: "{kv.example}"</div>}
                  </div>
                ))}
              </div>
            )}

            {/* Encouragement */}
            {data.encouragement && (
              <div style={{ textAlign: 'center', padding: '10px 0 4px', fontSize: 13, color: T.purpleLight, fontWeight: 600 }}>
                ✨ {data.encouragement}
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}

// ── Live waveform — real TTS amplitude, driven imperatively (no re-renders) ──
const WAVE_BAR_COUNT = 5;
function LiveWaveform({ levelRef, color }) {
  const barRefs = useRef([]);

  useEffect(() => {
    let raf;
    let t = 0;
    const tick = () => {
      t += 1;
      const level = levelRef?.current || 0;
      barRefs.current.forEach((el, i) => {
        if (!el) return;
        const jitter = 0.55 + 0.45 * Math.abs(Math.sin(t * 0.25 + i * 1.3));
        const h = 5 + level * 22 * jitter;
        el.style.height = `${h}px`;
      });
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [levelRef]);

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4, height: 27, marginTop: 8 }}>
      {Array.from({ length: WAVE_BAR_COUNT }).map((_, i) => (
        <div key={i} ref={el => (barRefs.current[i] = el)} style={{
          width: 4, height: 5, borderRadius: 999, background: color,
          transition: 'height 60ms linear',
        }} />
      ))}
    </div>
  );
}

// ── Conversation hero — big character presence, Speak/Duolingo-Max style ──
function ConversationHero({ photo, emoji, name, specialty, rating, accent, color, phase, isListening, levelRef, P }) {
  const speaking = phase === P.AI_PLAYING;

  const status = isListening
    ? { text: '👂 Listening...', color: T.rose }
    : phase === P.AI_PLAYING   ? { text: '🔊 Speaking...', color: T.green }
    : phase === P.LOADING_AUDIO ? { text: '⏳ Preparando audio...', color: T.muted }
    : (phase === P.PROCESSING || phase === P.CORRECTION) ? { text: '🤔 Thinking...', color: T.amber }
    : { text: '💬 Tu turno', color: T.purpleLight };

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
      padding: '20px 20px 16px', textAlign: 'center', position: 'relative',
      background: `radial-gradient(ellipse at 50% 0%, ${color}22 0%, transparent 72%)`,
    }}>
      <TeacherAvatar photo={photo} emoji={emoji} size={80} speaking={speaking} levelRef={levelRef} color={color} online />
      <div style={{ fontWeight: 900, fontSize: 18, marginTop: 6 }}>{name}</div>
      {(specialty || rating || accent) && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: T.muted, flexWrap: 'wrap', justifyContent: 'center' }}>
          {specialty}
          {rating && <span style={{ color: '#facc15', fontWeight: 700 }}>⭐ {rating}</span>}
          {accent && <span>{ACCENT_LABELS[accent]}</span>}
        </div>
      )}
      <div style={{
        display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 6,
        padding: '4px 13px', borderRadius: 20, fontSize: 12, fontWeight: 700,
        color: status.color, background: `${status.color}18`, border: `1px solid ${status.color}33`,
        transition: 'color .2s, background .2s',
      }}>
        {status.text}
      </div>
      {speaking && <LiveWaveform levelRef={levelRef} color={color} />}
    </div>
  );
}

// ── Objectives bar ─────────────────────────────────────────────
function ObjectivesBar({ objectives = [], turnIndex, maxTurns }) {
  const progress = Math.min(1, turnIndex / maxTurns);
  const completed = Math.floor(objectives.length * progress);

  return (
    <div style={{ background: T.card2, borderBottom: `1px solid ${T.border}`, padding: '8px 16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5, fontSize: 11 }}>
        <span style={{ fontWeight: 700, color: T.muted }}>OBJETIVOS</span>
        <span style={{ color: T.green, fontWeight: 700 }}>{Math.round(progress * 100)}%</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        {objectives.map((obj, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: i < completed ? T.green : T.muted }}>
            <span style={{ fontSize: 10 }}>{i < completed ? '✅' : '◯'}</span>
            {obj}
          </div>
        ))}
      </div>
      <div style={{ height: 3, background: T.border, borderRadius: 2, marginTop: 6, overflow: 'hidden' }}>
        <div style={{ width: `${progress * 100}%`, height: '100%', background: T.green,
          borderRadius: 2, transition: 'width 0.5s ease' }} />
      </div>
    </div>
  );
}

// ── Speed selector ─────────────────────────────────────────────
function SpeedSelector({ speed, onChange }) {
  const opts = [
    { key: 'slow', label: '🐢 Lento' },
    { key: 'normal', label: '🙂 Normal' },
    { key: 'fast', label: '🚀 Rápido' },
  ];
  return (
    <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
      {opts.map(o => (
        <button key={o.key} onClick={() => onChange(o.key)} style={{
          background: speed === o.key ? T.purple + '33' : T.card3,
          border: `1px solid ${speed === o.key ? T.purple + '66' : T.border}`,
          borderRadius: 8, padding: '4px 9px',
          color: speed === o.key ? T.purple : T.muted,
          fontSize: 10, fontWeight: 700, cursor: 'pointer',
        }}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

// ── Character selector screen ──────────────────────────────────
function CharacterSelect({ characters, onSelect, mod }) {
  const SPEED_LABELS = { 0.85: 'Habla lento', 0.92: 'Habla claro', 0.95: 'Ritmo natural', 0.97: 'Ritmo normal', 1.0: 'Ritmo normal', 1.02: 'Algo rápido', 1.05: 'Habla rápido' };
  return (
    <div style={{ minHeight: '100vh', background: T.bg, padding: '0 0 40px', animation: 'screenFadeIn .3s ease both' }}>
      <div style={{ textAlign: 'center', padding: '48px 20px 24px',
        background: 'linear-gradient(180deg,rgba(124,58,237,0.15) 0%,transparent 100%)' }}>
        <div style={{ fontSize: 48, marginBottom: 10 }}>{mod.emoji}</div>
        <div style={{ fontWeight: 900, fontSize: 22 }}>{mod.label}</div>
        <div style={{ color: T.muted, fontSize: 13, marginTop: 6 }}>Elige tu personaje para practicar</div>
      </div>
      <div style={{ padding: '0 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {characters.map(char => {
          const cd = CHARACTERS[char.name] || {};
          const speedLabel = SPEED_LABELS[cd.baseSpeed] || 'Ritmo normal';
          return (
            <button key={char.name} onClick={() => onSelect(char)}
              onMouseDown={e => e.currentTarget.style.transform = 'scale(0.98)'}
              onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
              style={{
                background: T.card, border: `1px solid ${T.border}`,
                borderRadius: 20, padding: '16px',
                display: 'flex', alignItems: 'center', gap: 14,
                cursor: 'pointer', textAlign: 'left', width: '100%',
                transition: 'transform 0.15s, border-color 0.2s',
              }}>
              <TeacherAvatar photo={cd.photo} emoji={cd.emoji || char.avatar} size={56} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div style={{ fontWeight: 800, fontSize: 16 }}>{char.name}</div>
                  {cd.rating && (
                    <span style={{ fontSize: 11, color: T.amber, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                      ⭐ {cd.rating}
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 12, color: T.muted, marginTop: 2 }}>
                  {cd.specialty || char.role}
                  {cd.experienceYears && ` · ${cd.experienceYears} años de experiencia`}
                </div>
                <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 10, color: T.purpleLight, background: `${T.purple}18`,
                    border: `1px solid ${T.purple}33`, borderRadius: 6, padding: '2px 7px', fontWeight: 600 }}>
                    {speedLabel}
                  </span>
                  {cd.accent && (
                    <span style={{ fontSize: 10, color: T.blueLight, background: `${T.blueLight}18`,
                      border: `1px solid ${T.blueLight}33`, borderRadius: 6, padding: '2px 7px', fontWeight: 600 }}>
                      {ACCENT_LABELS[cd.accent] || cd.accent}
                    </span>
                  )}
                  {char.description && (
                    <span style={{ fontSize: 10, color: T.muted, background: T.card2,
                      border: `1px solid ${T.border}`, borderRadius: 6, padding: '2px 7px' }}>
                      {char.description}
                    </span>
                  )}
                </div>
              </div>
              <div style={{ fontSize: 18, color: T.muted, flexShrink: 0 }}>›</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ── Confetti component ──────────────────────────────────────────
function Confetti({ active }) {
  if (!active) return null;
  const pieces = Array.from({ length: 24 }, (_, i) => ({
    key: i,
    color: ['#7c3aed','#3b82f6','#10b981','#f59e0b','#f43f5e','#a78bfa'][i % 6],
    left: `${Math.random() * 100}%`,
    delay: `${Math.random() * 0.6}s`,
    size: 6 + Math.random() * 8,
    rotate: Math.random() * 360,
  }));
  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, height: 300, pointerEvents: 'none', zIndex: 999, overflow: 'hidden' }}>
      {pieces.map(p => (
        <div key={p.key} style={{
          position: 'absolute', top: -20, left: p.left,
          width: p.size, height: p.size, borderRadius: 2,
          background: p.color, opacity: 0.85,
          animation: `confettifall 1.8s ${p.delay} ease-out forwards`,
          transform: `rotate(${p.rotate}deg)`,
        }} />
      ))}
    </div>
  );
}

// ── Enhanced Results screen ────────────────────────────────────
function ResultsScreen({ summary, module: mod, scenario, character, navigate, cat, mode = 'reallife' }) {
  const { scores = {}, narrative, xp = 50, practiceRecommendation, helpUsed = 0 } = summary;
  const overall = scores.overall || 75;
  const examPassed = mode === 'exam' && overall >= 75;
  const [animated, setAnimated] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  // Staged emotional reveal — nothing should land all at once.
  const [stage, setStage] = useState(0); // 0=hero, 1=ring, 2=badges, 3=skills, 4=narrative, 5=actions
  const [displayXp, setDisplayXp] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setStage(1), 150),
      setTimeout(() => setAnimated(true), 200),
      setTimeout(() => setShowConfetti(overall >= 75), 350),
      setTimeout(() => setShowConfetti(false), 2450),
      setTimeout(() => setStage(2), 900),
      setTimeout(() => setStage(3), 1150),
      setTimeout(() => setStage(4), 1350),
      setTimeout(() => setStage(5), 1550),
    ];
    return () => timers.forEach(clearTimeout);
  }, [overall]);

  // XP counts up once the badges stage reveals — a small, satisfying payoff.
  useEffect(() => {
    if (stage < 2) return;
    const start = performance.now();
    const duration = 700;
    let raf;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      setDisplayXp(Math.round(xp * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [stage, xp]);

  const skillRows = [
    { key: 'listening',     label: 'Listening',      emoji: '🎧', color: T.blueLight },
    { key: 'speaking',      label: 'Speaking',       emoji: '🗣️', color: T.green },
    { key: 'pronunciation', label: 'Pronunciación',  emoji: '🔊', color: T.amber },
    { key: 'grammar',       label: 'Gramática',      emoji: '📝', color: T.purple },
    { key: 'vocabulary',    label: 'Vocabulario',    emoji: '📚', color: T.purpleLight },
    { key: 'confidence',    label: 'Confianza',      emoji: '💪', color: T.rose },
  ];

  const charData = character ? (CHARACTERS[character.name] || {}) : {};

  const overallColor = overall >= 85 ? T.green : overall >= 70 ? T.amber : T.rose;
  const overallEmoji = overall >= 90 ? '🌟' : overall >= 80 ? '🎉' : overall >= 70 ? '👍' : overall >= 60 ? '💪' : '📚';

  const getGrade = (v) => v >= 90 ? 'Excelente' : v >= 80 ? 'Muy bien' : v >= 70 ? 'Bien' : v >= 60 ? 'Practicar' : 'Mejorar';

  // Animated ring radius calc
  const ringSize = 130, stroke = 10;
  const r = (ringSize - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const dash = animated ? (overall / 100) * circ : 0;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', padding: '0 18px 60px', overflowY: 'auto', animation: 'screenFadeIn .35s ease both' }}>
      <Confetti active={showConfetti} />

      {/* Hero header */}
      <div style={{ textAlign: 'center', paddingTop: 40, marginBottom: 24, animation: 'screenFadeIn 0.4s ease both' }}>
        <div style={{ fontSize: 32, marginBottom: 8, animation: overall >= 75 ? 'pulse 1.6s ease-in-out infinite' : 'none' }}>
          {overall >= 85 ? '🎉' : overall >= 70 ? '✨' : '💪'}
        </div>
        <h2 className="h2" style={{ marginBottom: 4, fontSize: 24 }}>
          {overall >= 85 ? '¡Excelente trabajo!' : overall >= 70 ? '¡Muy bien!' : '¡Sigue practicando!'}
        </h2>

        {character && (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10,
            background: 'rgba(255,255,255,.06)', border: '1px solid rgba(255,255,255,.08)', borderRadius: 20,
            padding: '6px 16px 6px 6px', marginBottom: 22 }}>
            <TeacherAvatar photo={charData.photo} emoji={charData.emoji || character.avatar} size={30} />
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: 12, fontWeight: 700 }}>con {character.name}</div>
              <div className="small muted">{scenario?.label}</div>
            </div>
          </div>
        )}

        {/* Animated SVG ring with a celebratory glow behind it when passing */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 20,
          opacity: stage >= 1 ? 1 : 0, transform: stage >= 1 ? 'scale(1)' : 'scale(0.85)',
          transition: 'opacity .4s ease, transform .4s cubic-bezier(0.34,1.3,0.64,1)' }}>
          <div style={{ position: 'relative', width: ringSize, height: ringSize }}>
            {overall >= 75 && (
              <div style={{ position: 'absolute', inset: -30, borderRadius: '50%',
                background: `radial-gradient(circle, ${overallColor}33 0%, transparent 70%)`,
                animation: 'pulseGlow 2.2s ease-in-out infinite' }} />
            )}
            <svg width={ringSize} height={ringSize} style={{ transform: 'rotate(-90deg)', position: 'absolute' }}>
              <circle cx={ringSize/2} cy={ringSize/2} r={r} fill="none" stroke="rgba(255,255,255,.08)" strokeWidth={stroke} />
              <circle cx={ringSize/2} cy={ringSize/2} r={r} fill="none" stroke={overallColor} strokeWidth={stroke}
                strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
                style={{ transition: 'stroke-dasharray 1.2s cubic-bezier(0.34,1.2,0.64,1)',
                  filter: `drop-shadow(0 0 14px ${overallColor}88)` }} />
            </svg>
            <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ fontSize: 32, marginBottom: 2 }}>{overallEmoji}</div>
              <div style={{ fontSize: 34, fontWeight: 900, color: overallColor, lineHeight: 1 }}>{overall}</div>
              <div className="small muted">de 100</div>
            </div>
          </div>
        </div>

        {/* XP + grade + help badges */}
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap',
          opacity: stage >= 2 ? 1 : 0, transform: stage >= 2 ? 'translateY(0)' : 'translateY(6px)',
          transition: 'opacity .35s ease, transform .35s cubic-bezier(0.34,1.3,0.64,1)' }}>
          <div className="pill yellow" style={{ gap: 6, padding: '8px 16px' }}>
            <span style={{ fontSize: 16 }}>⭐</span>
            <span style={{ fontSize: 15, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>+{displayXp} XP</span>
          </div>
          <div style={{ background: overallColor + '18', border: `1px solid ${overallColor}44`,
            borderRadius: 20, display: 'inline-flex', alignItems: 'center',
            gap: 5, padding: '8px 16px' }}>
            <span style={{ fontSize: 13, color: overallColor, fontWeight: 800 }}>{getGrade(overall)}</span>
          </div>
          {helpUsed > 0 && (
            <div className="pill" style={{ padding: '8px 12px', gap: 5 }}>
              <span>💡</span>
              <span style={{ fontSize: 11 }}>{helpUsed}x Coach</span>
            </div>
          )}
        </div>
      </div>

      {/* Skill bars */}
      <div className="premium-card" style={{ padding: '18px 20px', marginBottom: 14,
        opacity: stage >= 3 ? 1 : 0, transform: stage >= 3 ? 'translateY(0)' : 'translateY(10px)',
        transition: 'opacity .4s ease, transform .4s cubic-bezier(0.34,1.3,0.64,1)' }}>
        <div style={{ fontWeight: 800, fontSize: 11, marginBottom: 14, color: T.muted, letterSpacing: 1 }}>DESGLOSE DE HABILIDADES</div>
        {skillRows.map((s, idx) => {
          const val = scores[s.key] || 0;
          if (!val) return null;
          const grade = getGrade(val);
          return (
            <div key={s.key} style={{ marginBottom: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5, fontSize: 13, alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 15 }}>{s.emoji}</span>
                  <span style={{ fontWeight: 600 }}>{s.label}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 10, color: T.muted }}>{grade}</span>
                  <span style={{ fontWeight: 800, color: s.color, fontSize: 14 }}>{val}%</span>
                </div>
              </div>
              <div style={{ height: 7, background: T.border, borderRadius: 4, overflow: 'hidden' }}>
                <div style={{
                  width: stage >= 3 ? `${val}%` : '0%', height: '100%', background: `linear-gradient(90deg,${s.color}cc,${s.color})`,
                  borderRadius: 4, transition: `width ${0.6 + idx * 0.1}s cubic-bezier(0.34,1.56,0.64,1)`,
                  boxShadow: `0 0 10px ${s.color}55`,
                }} />
              </div>
            </div>
          );
        })}
      </div>

      {/* AI narrative — from Emily, the same coach persona used everywhere else */}
      {narrative && (
        <div style={{ background: T.purple + '12', border: `1px solid ${T.purple}30`,
          borderRadius: 18, padding: '16px 18px', marginBottom: 14,
          opacity: stage >= 4 ? 1 : 0, transform: stage >= 4 ? 'translateY(0)' : 'translateY(10px)',
          transition: 'opacity .4s ease, transform .4s cubic-bezier(0.34,1.3,0.64,1)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <TeacherAvatar photo={CHARACTERS['Emily']?.photo} emoji={CHARACTERS['Emily']?.emoji || '👩‍🏫'} size={28} />
            <div style={{ fontWeight: 800, fontSize: 13, color: T.purpleLight }}>Análisis de Emily, tu Coach</div>
          </div>
          <div style={{ fontSize: 13, lineHeight: 1.7, color: T.textSoft }}>{narrative}</div>
        </div>
      )}

      <div style={{
        opacity: stage >= 4 ? 1 : 0, transform: stage >= 4 ? 'translateY(0)' : 'translateY(10px)',
        transition: 'opacity .4s ease, transform .4s cubic-bezier(0.34,1.3,0.64,1)',
      }}>
      {/* Practice recommendation */}
      {practiceRecommendation && (
        <div style={{ background: T.green + '12', border: `1px solid ${T.green}30`,
          borderRadius: 16, padding: '14px 18px', marginBottom: 20 }}>
          <div style={{ fontSize: 12, fontWeight: 800, color: T.green, marginBottom: 6, letterSpacing: 0.5 }}>
            📅 PARA MAÑANA
          </div>
          <div style={{ fontSize: 13, lineHeight: 1.6, color: T.textSoft }}>
            {practiceRecommendation}
          </div>
        </div>
      )}

      {/* Exam mode: stars + certificate */}
      {mode === 'exam' && (
        <div style={{ background: examPassed ? `${T.green}12` : `${T.rose}12`,
          border: `1px solid ${examPassed ? T.green : T.rose}33`,
          borderRadius: 20, padding: '20px', marginBottom: 14, textAlign: 'center' }}>
          <div style={{ fontSize: 32, marginBottom: 8 }}>
            {overall >= 90 ? '⭐⭐⭐' : overall >= 75 ? '⭐⭐' : overall >= 60 ? '⭐' : ''}
          </div>
          <div style={{ fontWeight: 900, fontSize: 18, marginBottom: 4,
            color: examPassed ? T.green : T.rose }}>
            {examPassed ? '¡Examen aprobado!' : 'Sigue practicando'}
          </div>
          <div style={{ fontSize: 13, color: T.textSoft, marginBottom: examPassed ? 14 : 0, lineHeight: 1.5 }}>
            {examPassed
              ? `Obtuviste ${overall}/100. ¡El certificado de este módulo está desbloqueado!`
              : `Obtuviste ${overall}/100. Necesitas al menos 75 para aprobar. ¡Inténtalo de nuevo!`
            }
          </div>
          {examPassed && (
            <button onClick={() => navigate('certificate', { module: mod, score: overall })} style={{
              background: T.g1, border: 'none', borderRadius: 12, padding: '12px 24px',
              color: '#fff', fontWeight: 800, fontSize: 14, cursor: 'pointer',
            }}>
              🏆 Ver mi certificado
            </button>
          )}
        </div>
      )}

      {/* Speaking mode: pronunciation focus */}
      {mode === 'speaking' && (scores.pronunciation || scores.fluency) && (
        <div style={{ background: `${T.green}12`, border: `1px solid ${T.green}30`,
          borderRadius: 18, padding: '14px 18px', marginBottom: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: T.green, marginBottom: 10, letterSpacing: 0.5 }}>
            🎤 EVALUACIÓN DE VOZ
          </div>
          {[
            { key: 'pronunciation', label: 'Pronunciación', emoji: '🔊' },
            { key: 'fluency',       label: 'Fluidez',       emoji: '🌊' },
            { key: 'confidence',    label: 'Confianza',     emoji: '💪' },
          ].filter(s => scores[s.key]).map((s, i) => {
            const v = scores[s.key];
            return (
              <div key={s.key} style={{ marginBottom: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                  <span>{s.emoji} {s.label}</span>
                  <span style={{ fontWeight: 800, color: T.green }}>{v}%</span>
                </div>
                <div style={{ height: 6, background: T.border, borderRadius: 3, overflow: 'hidden' }}>
                  <div style={{ width: `${v}%`, height: '100%',
                    background: `linear-gradient(90deg,${T.green}cc,${T.green})`,
                    borderRadius: 3, transition: `width ${0.6 + i * 0.15}s cubic-bezier(0.34,1.56,0.64,1)` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Writing mode: grammar/vocab focus */}
      {mode === 'writing' && (scores.grammar || scores.vocabulary) && (
        <div style={{ background: `${T.amber}12`, border: `1px solid ${T.amber}30`,
          borderRadius: 18, padding: '14px 18px', marginBottom: 14 }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: T.amber, marginBottom: 10, letterSpacing: 0.5 }}>
            ✍️ EVALUACIÓN DE ESCRITURA
          </div>
          {[
            { key: 'grammar',    label: 'Gramática',   emoji: '📝' },
            { key: 'vocabulary', label: 'Vocabulario', emoji: '📚' },
          ].filter(s => scores[s.key]).map((s, i) => {
            const v = scores[s.key];
            return (
              <div key={s.key} style={{ marginBottom: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                  <span>{s.emoji} {s.label}</span>
                  <span style={{ fontWeight: 800, color: T.amber }}>{v}%</span>
                </div>
                <div style={{ height: 6, background: T.border, borderRadius: 3, overflow: 'hidden' }}>
                  <div style={{ width: `${v}%`, height: '100%',
                    background: `linear-gradient(90deg,${T.amber}cc,${T.amber})`,
                    borderRadius: 3, transition: `width ${0.6 + i * 0.15}s cubic-bezier(0.34,1.56,0.64,1)` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10,
        opacity: stage >= 5 ? 1 : 0, transform: stage >= 5 ? 'translateY(0)' : 'translateY(10px)',
        transition: 'opacity .4s ease, transform .4s cubic-bezier(0.34,1.3,0.64,1)' }}>
        {mode !== 'exam' && (
          <button className="primary-btn" onClick={() => navigate('conversation', { module: mod, scenario, cat, mode })}>
            🔄 Repetir este escenario
          </button>
        )}
        {mode === 'exam' && !examPassed && (
          <button className="primary-btn" onClick={() => navigate('conversation', { module: mod, scenario, cat, mode: 'exam' })}>
            🔄 Intentar examen de nuevo
          </button>
        )}
        {mod?.isFreeMode ? (
          <button className="secondary-btn" style={{ width: '100%' }} onClick={() => navigate('free-practice')}>
            🎭 Nueva práctica libre
          </button>
        ) : (
          <button className="secondary-btn" style={{ width: '100%' }} onClick={() => navigate('practice-mode', { module: mod, scenario, cat })}>
            ← Elegir otro modo
          </button>
        )}
        <button onClick={() => navigate('dashboard')} style={{
          background: 'none', border: 'none', color: 'var(--muted)', fontSize: 13,
          cursor: 'pointer', padding: 10,
        }}>
          Ir al inicio
        </button>
      </div>
    </div>
  );
}

// ── Mode config ────────────────────────────────────────────────
const MODE_CONFIG = {
  listening: { label: '🎧 Listening',  color: '#60a5fa', voiceOnly: false, textOnly: false, noHelp: false, compressionFocus: true },
  speaking:  { label: '🎤 Speaking',   color: '#10b981', voiceOnly: true,  textOnly: false, noHelp: false },
  writing:   { label: '✍️ Writing',    color: '#f59e0b', voiceOnly: false, textOnly: true,  noHelp: false },
  reallife:  { label: '💬 Real Life',  color: '#a78bfa', voiceOnly: false, textOnly: false, noHelp: false },
  exam:      { label: '📝 Examen',     color: '#f43f5e', voiceOnly: false, textOnly: false, noHelp: true, isExam: true },
};

// ── Main ConversationScreen ────────────────────────────────────
export default function ConversationScreen({ module: mod, scenario, cat, mode = 'reallife', navigate }) {
  // ── Character selection ──────────────────────────────────────
  const hasMultiChar = mod?.characters?.length > 1;
  const [selectedChar, setSelectedChar] = useState(
    hasMultiChar ? null : (mod?.persona ? { name: mod.persona.name, role: mod.persona.role, avatar: mod.persona.avatar } : null)
  );

  // ── Mode config ─────────────────────────────────────────────
  const modeCfg = MODE_CONFIG[mode] || MODE_CONFIG.reallife;

  // ── State ───────────────────────────────────────────────────
  const [phase, setPhase] = useState(hasMultiChar ? P.CHAR_SELECT : P.LOADING_AUDIO);
  const [messages, setMessages] = useState([]);
  const [turnIndex, setTurnIndex] = useState(0);
  // Writing mode always starts in text; Speaking mode never text
  const [preferText, setPreferText] = useState(modeCfg.textOnly);
  const [inputText, setInputText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const micLevel = useMicLevel(isListening); // 0..1, drives the live mic-button glow
  const [interimText, setInterimText] = useState('');
  const [speed, setSpeed] = useState('normal');
  const [corrections, setCorrections] = useState([]);
  const [sessionSummary, setSessionSummary] = useState(null);
  const [translatingId, setTranslatingId] = useState(null);
  const [suggestPanel, setSuggestPanel] = useState(null); // null | { loading, data }
  const [helpMePanel, setHelpMePanel] = useState(null);  // null | { loading, data, msgId }
  const [coachPanel, setCoachPanel] = useState(null);    // null | { loading, data }
  const [helpUsedCount, setHelpUsedCount] = useState(0);
  const EXAM_DURATION = 15 * 60;
  const [examSecondsLeft, setExamSecondsLeft] = useState(EXAM_DURATION);
  const [accentSpeed, setAccentSpeed] = useState(1.0); // Listening accent training

  // ── Refs ────────────────────────────────────────────────────
  const audioCtrlRef      = useRef(null);
  const listenCtrlRef     = useRef(null);
  const bottomRef         = useRef(null);
  const inputRef          = useRef(null);
  const playedAudioRef    = useRef(new Set());
  const speakingLevelRef  = useRef(0); // real TTS playback amplitude, 0..1 — read imperatively by TeacherAvatar
  const sessionStartRef   = useRef(Date.now());
  const conversationIdRef = useRef(null);
  const helpPressCountsRef = useRef({});

  // Derived
  // Memoized so it's referentially stable across renders — otherwise every
  // memo()'d child that receives `persona` (e.g. AudioMsgCard) would re-render anyway.
  const persona = useMemo(() => (
    selectedChar
      ? { name: selectedChar.name, role: selectedChar.role, avatar: selectedChar.avatar }
      : (mod?.persona || { name: 'AI', role: 'Instructor', avatar: '🤖' })
  ), [selectedChar, mod?.persona]);

  const charData = getCharacter(persona.name);
  const voiceName = getPersonaVoice(persona.name);
  const level = 'A2';

  const getEffectiveSpeed = useCallback(() => {
    if (mode === 'listening') return accentSpeed;
    const speedMult = SPEEDS[speed] || 1.0;
    return charData.baseSpeed * speedMult;
  }, [mode, accentSpeed, speed, charData.baseSpeed]);

  // ── Message helpers ─────────────────────────────────────────
  const addMsg = useCallback((msg) => {
    const stamped = { createdAt: Date.now(), ...msg };
    setMessages(prev => [...prev, stamped]);
    return stamped;
  }, []);

  const updateMsg = useCallback((id, patch) => {
    setMessages(prev => prev.map(m => m.id === id ? { ...m, ...patch } : m));
  }, []);

  // ── Exam countdown timer ────────────────────────────────────
  useEffect(() => {
    if (mode !== 'exam') return;
    const activeDone = [P.RESULTS, P.CHAR_SELECT, P.SUMMARY_LOAD];
    if (activeDone.includes(phase)) return;
    const id = setInterval(() => {
      setExamSecondsLeft(s => {
        if (s <= 1) { clearInterval(id); return 0; }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [mode, phase]);

  // ── Scroll to bottom ────────────────────────────────────────
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  // ── Audio player ────────────────────────────────────────────
  const playAiAudio = useCallback((text, msgId) => {
    if (playedAudioRef.current.has(msgId)) return;
    playedAudioRef.current.add(msgId);

    window.speechSynthesis?.cancel();
    updateMsg(msgId, { audioState: 'playing' });

    const effectiveSpeed = getEffectiveSpeed();

    playCharacterVoice(text, {
      voice: voiceName,
      speed: effectiveSpeed,
      onStart: () => {
        setPhase(P.AI_PLAYING);
        updateMsg(msgId, { audioState: 'playing' });
      },
      onEnd: () => {
        updateMsg(msgId, { audioState: 'done' });
        setPhase(P.AI_DONE);
        setPreferText(false);
      },
      onError: () => {
        updateMsg(msgId, { audioState: 'done' });
        setPhase(P.AI_DONE);
      },
      onAutoplayBlocked: (triggerFn) => {
        updateMsg(msgId, { audioState: 'blocked', triggerPlay: triggerFn });
        setPhase(P.AI_DONE);
      },
      // Real playback amplitude, written straight to a ref (no setState)
      // so the live waveform never triggers a screen-wide re-render.
      onLevel: (lvl) => { speakingLevelRef.current = lvl; },
    }).then(ctrl => { audioCtrlRef.current = ctrl; }).catch(() => {
      updateMsg(msgId, { audioState: 'done' });
      setPhase(P.AI_DONE);
    });
  }, [voiceName, getEffectiveSpeed, updateMsg]);

  // Stable per-message handlers (not re-created per bubble) so AudioMsgCard's
  // memo() actually skips re-rendering bubbles unrelated to the one that changed.
  const handleReplayAudio = useCallback((msg) => {
    if (msg.triggerPlay) { msg.triggerPlay(); return; }
    playedAudioRef.current.delete(msg.id);
    updateMsg(msg.id, { audioState: 'loading' });
    setTimeout(() => playAiAudio(msg.content, msg.id), 100);
  }, [updateMsg, playAiAudio]);

  const handleToggleTranscript = useCallback((msgId, currentlyShown) => {
    updateMsg(msgId, { showTranscript: !currentlyShown });
  }, [updateMsg]);

  // ── Mount: show opening message ─────────────────────────────
  useEffect(() => {
    if (phase === P.CHAR_SELECT) return;  // wait for char selection

    let cancelled = false;
    const msgId = Date.now() + Math.random();
    window.speechSynthesis?.cancel();

    const openingText = scenario?.opening || `Hi! I'm ${persona.name}. Ready to practice?`;

    const msg = {
      id: msgId, role: 'ai', content: openingText,
      audioState: 'loading', showTranscript: false,
      translation: null, explanation: null,
      isTurn: getTurnMode(mode, 0).ai,
      createdAt: Date.now(),
    };
    setMessages([msg]);
    setPhase(P.LOADING_AUDIO);

    const delay = setTimeout(() => {
      if (cancelled) return;
      playAiAudio(openingText, msgId);
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(delay);
      audioCtrlRef.current?.stop();
      window.speechSynthesis?.cancel();
      setMessages([]);
      setPhase(P.LOADING_AUDIO);
      playedAudioRef.current.clear();
    };
  }, [selectedChar]); // eslint-disable-line

  // ── Translate a message ─────────────────────────────────────
  const handleTranslate = useCallback(async (msgId, content) => {
    const msg = messages.find(m => m.id === msgId);
    if (msg?.translation) { updateMsg(msgId, { translation: null }); return; }
    setTranslatingId(msgId);
    try {
      const { translation } = await aiApi.translate({ text: content });
      updateMsg(msgId, { translation });
    } catch { updateMsg(msgId, { translation: '(Error de traducción)' }); }
    finally { setTranslatingId(null); }
  }, [messages, updateMsg]);

  // ── "Ayúdame" — auto-explain AI message ─────────────────────
  const handleHelpMe = useCallback(async (msgId, content) => {
    const currentCount = helpPressCountsRef.current[msgId] || 0;
    const simplificationLevel = Math.min(currentCount, 2);
    helpPressCountsRef.current[msgId] = currentCount + 1;

    setHelpUsedCount(c => c + 1);
    setHelpMePanel({ loading: true, data: null, msgId });

    try {
      const data = await aiApi.helpMeUnderstand({
        message: content,
        context: scenario?.label || mod?.label,
        level,
        simplificationLevel,
        personaName: persona.name,
      });
      setHelpMePanel(prev => prev?.msgId === msgId ? { ...prev, loading: false, data } : prev);
    } catch {
      setHelpMePanel(prev => prev?.msgId === msgId ? {
        ...prev, loading: false,
        data: {
          meaning: 'No se pudo cargar la explicación. Por favor intenta de nuevo.',
          keywords: [],
          suggestedReplies: [
            { level: 'easy',         text: 'I see.',                    translation: 'Ya veo.' },
            { level: 'natural',      text: 'I understand, thank you.',   translation: 'Entiendo, gracias.' },
            { level: 'professional', text: 'Thank you for clarifying.',  translation: 'Gracias por aclarar.' },
          ],
          teacherTip: '¡No te rindas! Cada conversación te hace más fuerte.',
        },
      } : prev);
    }
  }, [scenario, mod, level, persona.name]);

  // ── 💡 Coach — comprehensive teaching advice ────────────────
  const handleCoach = useCallback(async () => {
    if (coachPanel) { setCoachPanel(null); return; }
    setHelpUsedCount(c => c + 1);
    setCoachPanel({ loading: true, data: null });

    const lastAiMsg = [...messages].reverse().find(m => m.role === 'ai');
    const history = messages
      .filter(m => m.role === 'ai' || m.role === 'user')
      .map(m => ({ role: m.role === 'ai' ? 'assistant' : 'user', content: m.content }));

    try {
      const data = await aiApi.coach({
        lastAiMessage: lastAiMsg?.content || '',
        conversationHistory: history,
        level,
        scenario: scenario?.label,
        characterName: persona.name,
      });
      setCoachPanel({ loading: false, data });
    } catch {
      setCoachPanel({
        loading: false,
        data: {
          whatToSay: { easy: 'Yes, of course.', natural: 'Sure, I can help you with that.', advanced: 'Absolutely, let me take care of that right away.' },
          whyItWorks: 'Esta respuesta confirma que entendiste y estás listo para continuar.',
          pronunciationTip: 'La palabra "sure" suena como "shur" — no como "su-re". Es una sola sílaba.',
          avoidThis: 'Evita decir solo "Yes" sin añadir algo más — suena muy cortante.',
          keyVocabulary: [{ word: 'of course', meaning: 'por supuesto', example: 'Of course, right away!' }],
          encouragement: '¡Confía en ti mismo! Ya conoces más inglés del que crees.',
        },
      });
    }
  }, [coachPanel, messages, scenario, level, persona.name]);

  // ── Suggest replies ("¿Qué puedo decir?") ──────────────────
  const handleSuggestReplies = useCallback(async () => {
    if (suggestPanel) { setSuggestPanel(null); return; }
    setHelpUsedCount(c => c + 1);
    setSuggestPanel({ loading: true, data: null });

    // Get the last AI message text for context
    const lastAiMsg = [...messages].reverse().find(m => m.role === 'ai');
    const history = messages
      .filter(m => m.role === 'ai' || m.role === 'user')
      .map(m => ({ role: m.role === 'ai' ? 'assistant' : 'user', content: m.content }));

    try {
      const data = await aiApi.suggestReplies({
        scenario: scenario?.label,
        module: mod?.id,
        level,
        lastAiMessage: lastAiMsg?.content || '',
        conversationHistory: history,
        characterName: persona.name,
      });
      setSuggestPanel({ loading: false, data });
    } catch {
      setSuggestPanel({
        loading: false,
        data: {
          softHint: 'Puedes responder de manera natural y continuar la conversación.',
          guidedPattern: "Yes, _____. I'll _____ right away.",
          suggestions: [
            { text: "Of course!", translation: "¡Por supuesto!", difficulty: "easy" },
            { text: "Sure, I can help you with that.", translation: "Claro, puedo ayudarte con eso.", difficulty: "medium" },
          ],
        },
      });
    }
  }, [suggestPanel, messages, scenario, mod, level, persona.name]);

  // ── Use suggested answer (places text in input, doesn't submit) ─
  // Speaking mode never switches to text input — student still submits by mic.
  const handleUseAnswer = useCallback((text) => {
    if (modeCfg.voiceOnly) { handleSubmit(text, 'voice'); return; }
    setInputText(text);
    setPreferText(true);
    setSuggestPanel(null);
    setTimeout(() => inputRef.current?.focus(), 100);
  }, [modeCfg.voiceOnly]); // eslint-disable-line -- handleSubmit is declared below; referenced only inside the callback body, not at declaration time

  // ── Submit student answer ───────────────────────────────────
  const handleSubmit = useCallback(async (text, inputType = 'voice') => {
    if (!text?.trim() || phase === P.PROCESSING) return;

    listenCtrlRef.current?.stop();
    setIsListening(false);
    setInterimText('');
    setInputText('');

    const userMsgId = Date.now() + Math.random();
    addMsg({ id: userMsgId, role: 'user', content: text });
    setPhase(P.PROCESSING);

    const newTurnIndex = turnIndex + 1;
    setTurnIndex(newTurnIndex);

    // ── End of session ─────────────────────────────────────
    if (newTurnIndex >= MAX_TURNS) {
      const corrData = await runCorrection(text, inputType);
      const allCorr = [...corrections, corrData];
      setCorrections(allCorr);
      await finalizeSession(allCorr);
      return;
    }

    // ── Correction (parallel with AI chat) ────────────────
    const [corrData, aiReply] = await Promise.all([
      runCorrection(text, inputType),
      runAiChat(text, newTurnIndex),
    ]);

    const newCorr = [...corrections, corrData];
    setCorrections(newCorr);

    // Show correction card if there was an error
    if (corrData?.hasError || corrData?.good) {
      const corrId = Date.now() + Math.random();
      addMsg({ id: corrId, role: 'correction', data: corrData });
      setPhase(P.CORRECTION);
      await new Promise(r => setTimeout(r, 2000));
    }

    // ── AI response ───────────────────────────────────────
    const aiText = aiReply || 'I see. Tell me more.';
    const aiMsgId = Date.now() + Math.random();
    const turn = getTurnMode(mode, newTurnIndex);

    if (turn.ai === 'audio') {
      addMsg({ id: aiMsgId, role: 'ai', content: aiText, audioState: 'loading', showTranscript: false, translation: null, explanation: null });
      setPhase(P.LOADING_AUDIO);
      playAiAudio(aiText, aiMsgId);
    } else {
      addMsg({ id: aiMsgId, role: 'ai', content: aiText, audioState: 'text', showTranscript: true, translation: null, explanation: null });
      setPhase(P.AI_DONE);
      setPreferText(false);
    }
  }, [phase, turnIndex, corrections, addMsg, playAiAudio]); // eslint-disable-line

  async function runCorrection(text, inputType) {
    try {
      return await aiApi.correction({
        userText: text, scenario: scenario?.label,
        module: mod?.id, level, inputType,
        conversationId: conversationIdRef.current,
      });
    } catch { return null; }
  }

  async function runAiChat(text, newTurnIndex) {
    try {
      const hist = messages
        .filter(m => m.role === 'ai' || m.role === 'user')
        .map(m => ({ role: m.role === 'ai' ? 'assistant' : 'user', content: m.content }));
      hist.push({ role: 'user', content: text });

      const { reply } = await aiApi.chat({
        messages: hist,
        systemPrompt: mod?.systemPrompt,
        scenario: scenario?.label,
        personaName: persona.name,
        level,
        difficulty: speed === 'fast' ? 'hard' : speed === 'slow' ? 'easy' : 'normal',
        speed,
        conversationId: conversationIdRef.current,
      });
      return reply;
    } catch { return "I see. Let's continue."; }
  }

  async function finalizeSession(allCorr) {
    setPhase(P.SUMMARY_LOAD);
    setSuggestPanel(null);
    setHelpMePanel(null);
    setCoachPanel(null);
    try {
      const result = await aiApi.sessionSummary({
        corrections: allCorr.filter(Boolean),
        scenario: scenario?.label,
        module: mod?.id,
        level,
        totalTurns: MAX_TURNS,
        characterName: persona.name,
        helpUsedCount,
      });

      // Reduce XP slightly if help was used (max -20%)
      const helpPenalty = Math.min(helpUsedCount * 4, 20);
      const finalXp = Math.max(15, Math.round(result.xp * (1 - helpPenalty / 100)));

      // Adjust scores slightly if lots of help was used
      const scorePenalty = Math.min(helpUsedCount * 2, 10);
      const adjustedScores = Object.fromEntries(
        Object.entries(result.scores).map(([k, v]) => [k, Math.max(50, v - scorePenalty)])
      );

      await statsApi.completeConversation({
        scores: adjustedScores,
        xp: finalXp,
        durationSecs: Math.round((Date.now() - sessionStartRef.current) / 1000),
        exchanges: allCorr.length,
        moduleId: mod?.id,
      }).catch(() => {});

      setSessionSummary({
        scores: adjustedScores,
        narrative: result.summary,
        xp: finalXp,
        practiceRecommendation: result.practiceRecommendation,
        helpUsed: helpUsedCount,
      });
      setPhase(P.RESULTS);
    } catch {
      setSessionSummary({ scores: { overall: 75 }, narrative: '¡Buena práctica! Sigue así.', xp: 40 });
      setPhase(P.RESULTS);
    }
  }

  // ── Voice input ─────────────────────────────────────────────
  const startVoice = useCallback(() => {
    if (isListening) { listenCtrlRef.current?.stop(); setIsListening(false); setInterimText(''); return; }

    listenCtrlRef.current = startListening({
      onInterim: (t) => setInterimText(t),
      onFinal: (t) => { setIsListening(false); setInterimText(''); handleSubmit(t, 'voice'); },
      onError: (msg) => { setIsListening(false); setInterimText(''); console.warn('[STT]', msg); },
      onEnd: () => { setIsListening(false); },
    });
    if (listenCtrlRef.current) setIsListening(true);
  }, [isListening, handleSubmit]);

  // ── Recording duration counter (1Hz, cheap — not part of the 60fps audio path) ──
  const [listenElapsedSec, setListenElapsedSec] = useState(0);
  useEffect(() => {
    if (!isListening) { setListenElapsedSec(0); return; }
    const start = Date.now();
    const id = setInterval(() => setListenElapsedSec(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(id);
  }, [isListening]);

  // ── Character selected ──────────────────────────────────────
  function handleCharSelect(char) {
    setSelectedChar(char);
    setPhase(P.LOADING_AUDIO);  // mount effect watching selectedChar will kick in
  }

  // ── Shortcuts ───────────────────────────────────────────────
  const lastUserMsgId = [...messages].reverse().find(m => m.role === 'user')?.id;
  const canRespond = phase === P.AI_DONE || phase === P.CORRECTION;
  // Mode overrides: Speaking = always voice, Writing = always text
  const showVoice  = canRespond && !modeCfg.textOnly && !preferText && CAN_LISTEN;
  const showText   = canRespond && (modeCfg.textOnly || preferText || !CAN_LISTEN);

  // ── Character select screen ─────────────────────────────────
  if (phase === P.CHAR_SELECT) {
    return (
      <CharacterSelect
        characters={mod.characters}
        mod={mod}
        onSelect={handleCharSelect}
      />
    );
  }

  // ── Results screen ──────────────────────────────────────────
  if (phase === P.RESULTS && sessionSummary) {
    return (
      <ResultsScreen
        summary={sessionSummary}
        module={mod}
        scenario={scenario}
        character={selectedChar}
        navigate={navigate}
        cat={cat}
        mode={mode}
      />
    );
  }

  // ── Summary loading ─────────────────────────────────────────
  if (phase === P.SUMMARY_LOAD) {
    return (
      <div style={{ minHeight: '100vh', background: T.bg, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20, padding: 32, animation: 'screenFadeIn .3s ease both' }}>
        <div style={{ width: 80, height: 80, borderRadius: '50%',
          background: 'linear-gradient(135deg,rgba(124,58,237,0.3),rgba(59,130,246,0.2))',
          border: `2px solid ${T.purple}44`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          animation: 'pulse 1.5s ease-in-out infinite', fontSize: 36 }}>
          👩‍🏫
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontWeight: 800, fontSize: 18, marginBottom: 6 }}>Emily está analizando...</div>
          <div style={{ color: T.muted, fontSize: 13, lineHeight: 1.5 }}>
            Preparando tu feedback personalizado
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {['Pronunciación', 'Gramática', 'Fluidez'].map((label, i) => (
            <div key={label} style={{ background: T.card, border: `1px solid ${T.border}`,
              borderRadius: 20, padding: '4px 12px', fontSize: 11, color: T.muted,
              animation: `fadeIn 0.5s ${i * 0.3}s ease both` }}>
              {label}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ── Main conversation UI ────────────────────────────────────
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', display: 'flex', flexDirection: 'column', animation: 'screenFadeIn .3s ease both' }}>

      {/* ── Slim top bar ── */}
      <div className="chat-header">
        <button className="icon-btn" style={{ width: 38, height: 38, fontSize: 16 }}
          onClick={() => mod?.isFreeMode ? navigate('free-practice') : navigate('practice-mode', { module: mod, scenario, cat })}>
          ←
        </button>

        <div style={{ flex: 1, minWidth: 0 }}>
          <span className="small muted" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }}>
            {persona.role} · {scenario?.label || 'Práctica libre'}
          </span>
        </div>

        {/* Mode badge + turn progress */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4, flexShrink: 0 }}>
          <div style={{ fontSize: 9, fontWeight: 800, color: modeCfg.color,
            background: `${modeCfg.color}18`, border: `1px solid ${modeCfg.color}33`,
            borderRadius: 6, padding: '2px 7px', whiteSpace: 'nowrap' }}>
            {modeCfg.label}
          </div>
          {mode === 'exam' ? (
            <div style={{
              fontSize: 12, fontWeight: 800, fontVariantNumeric: 'tabular-nums',
              color: examSecondsLeft <= 60 ? T.rose : examSecondsLeft <= 180 ? T.amber : T.green,
              background: examSecondsLeft <= 60 ? `${T.rose}18` : 'transparent',
              borderRadius: 6, padding: examSecondsLeft <= 60 ? '1px 5px' : 0,
              transition: 'color 0.5s',
            }}>
              ⏱ {Math.floor(examSecondsLeft / 60).toString().padStart(2, '0')}:{(examSecondsLeft % 60).toString().padStart(2, '0')}
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <div style={{ fontSize: 10, color: T.muted }}>{turnIndex}/{MAX_TURNS}</div>
              <div style={{ width: 40, height: 4, background: T.border, borderRadius: 2, overflow: 'hidden' }}>
                <div style={{ width: `${(turnIndex / MAX_TURNS) * 100}%`, height: '100%', background: modeCfg.color, borderRadius: 2, transition: 'width 0.4s ease' }} />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Character hero — big presence, pulses while speaking ── */}
      <ConversationHero
        photo={charData.photo}
        emoji={charData.emoji || persona.avatar}
        name={persona.name}
        specialty={charData.specialty}
        rating={charData.rating}
        accent={charData.accent}
        color={modeCfg.color}
        phase={phase}
        isListening={isListening}
        levelRef={speakingLevelRef}
        P={P}
      />

      {/* ── Objectives bar ── */}
      {mod?.objectives?.length > 0 && (
        <ObjectivesBar
          objectives={mod.objectives}
          turnIndex={turnIndex}
          maxTurns={MAX_TURNS}
        />
      )}

      {/* ── Speed / Accent selector ── */}
      {mode === 'listening' ? (
        <div style={{ padding: '8px 16px', background: T.bg, borderBottom: `1px solid ${T.border}44`,
          display: 'flex', alignItems: 'center', gap: 8, overflowX: 'auto' }}>
          <span style={{ fontSize: 11, color: T.blueLight, fontWeight: 700, flexShrink: 0 }}>🎧 ACENTO</span>
          {[
            { label: 'Americano', speed: 1.0 },
            { label: 'Sureño', speed: 0.9 },
            { label: 'NY', speed: 1.08 },
            { label: 'California', speed: 1.05 },
            { label: 'Latino', speed: 0.97 },
            { label: 'British', speed: 0.95 },
            { label: 'Rápido', speed: 1.15 },
          ].map(a => (
            <button key={a.label} onClick={() => setAccentSpeed(a.speed)} style={{
              flexShrink: 0, background: accentSpeed === a.speed ? T.blueLight : T.card,
              border: `1px solid ${accentSpeed === a.speed ? T.blueLight : T.border}`,
              borderRadius: 8, padding: '3px 9px', fontSize: 10, fontWeight: 700,
              color: accentSpeed === a.speed ? '#fff' : T.muted, cursor: 'pointer',
            }}>{a.label}</button>
          ))}
        </div>
      ) : (
        <div style={{ padding: '8px 16px', background: T.bg, borderBottom: `1px solid ${T.border}44`,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 11, color: T.muted, fontWeight: 600 }}>VELOCIDAD</span>
          <SpeedSelector speed={speed} onChange={setSpeed} />
        </div>
      )}

      {/* ── Messages ── */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '14px 16px 8px',
        display: 'flex', flexDirection: 'column', gap: 14 }}>

        {messages.map((msg) => {
          if (msg.role === 'ai' && msg.audioState !== 'text') {
            return (
              <div key={msg.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                <AudioMsgCard
                  msg={msg}
                  persona={persona}
                  translating={translatingId === msg.id}
                  onReplay={handleReplayAudio}
                  onToggleTranscript={handleToggleTranscript}
                  onTranslate={handleTranslate}
                  onHelpMe={handleHelpMe}
                  hideHelp={modeCfg.noHelp}
                />
                <div style={{ fontSize: 10, color: T.muted, marginTop: 4, marginLeft: 6 }}>{formatTime(msg.createdAt)}</div>
              </div>
            );
          }

          if (msg.role === 'ai' && msg.audioState === 'text') {
            return (
              <div key={msg.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                <div style={aiBubble}>
                  <div style={{ fontSize: 12, color: T.muted, marginBottom: 6 }}>💬 {persona.name}</div>
                  <div style={{ fontSize: 14, lineHeight: 1.5, marginBottom: 10 }}>{msg.content}</div>
                  {!modeCfg.noHelp && (
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                      <SmallBtn onClick={() => handleTranslate(msg.id, msg.content)} active={Boolean(msg.translation)}>
                        {translatingId === msg.id ? '...' : msg.translation ? '🌐 Ocultar' : '🇪🇸 Traducir'}
                      </SmallBtn>
                      <SmallBtn onClick={() => handleHelpMe(msg.id, msg.content)} color={T.rose}>🆘 Ayúdame</SmallBtn>
                    </div>
                  )}
                  {msg.translation && (
                    <div style={{ fontSize: 12, color: T.textSoft, fontStyle: 'italic',
                      background: T.card3, borderRadius: 8, padding: '5px 8px', marginTop: 8 }}>
                      🇪🇸 {msg.translation}
                    </div>
                  )}
                </div>
                <div style={{ fontSize: 10, color: T.muted, marginTop: 4, marginLeft: 6 }}>{formatTime(msg.createdAt)}</div>
              </div>
            );
          }

          if (msg.role === 'user') {
            const isLastUser = msg.id === lastUserMsgId;
            const seen = isLastUser && phase !== P.PROCESSING;
            return (
              <div key={msg.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                <div style={userBubble}>{msg.content}</div>
                <div style={{ fontSize: 10, color: T.muted, marginTop: 4, marginRight: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
                  {formatTime(msg.createdAt)}
                  {isLastUser && (
                    <span style={{ color: seen ? T.blueLight : T.muted, transition: 'color .3s' }}>
                      {seen ? '✓✓ Visto' : '✓ Enviado'}
                    </span>
                  )}
                </div>
              </div>
            );
          }

          if (msg.role === 'correction' && msg.data) {
            return <FeedbackCard key={msg.id} data={msg.data} mode={mode} />;
          }

          return null;
        })}

        {/* Processing indicator */}
        {phase === P.PROCESSING && (
          <div style={aiBubble}>
            <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
              {[0, 1, 2].map(i => (
                <div key={i} style={{ width: 7, height: 7, borderRadius: '50%', background: T.muted,
                  animation: `bounce 1s ${i * 0.2}s ease-in-out infinite` }} />
              ))}
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* ── Bottom input area ── */}
      <div style={{ background: 'rgba(7,16,31,.95)', backdropFilter: 'blur(22px)', borderTop: '1px solid rgba(255,255,255,.07)',
        padding: '12px 16px', paddingBottom: 'max(14px, env(safe-area-inset-bottom))' }}>

        {/* Help buttons — hidden in Exam mode */}
        {canRespond && !modeCfg.noHelp && (
          <div style={{ display: 'flex', gap: 6, marginBottom: 10, flexWrap: 'wrap' }}>
            <button onClick={handleSuggestReplies} style={{
              background: suggestPanel ? T.purple + '22' : T.card3,
              border: `1px solid ${suggestPanel ? T.purple + '66' : T.border}`,
              borderRadius: 10, padding: '6px 11px', cursor: 'pointer',
              fontSize: 12, fontWeight: 700,
              color: suggestPanel ? T.purpleLight : T.muted,
            }}>
              💬 ¿Qué decir?
            </button>
            <button onClick={handleCoach} style={{
              background: coachPanel ? T.blueLight + '25' : T.card3,
              border: `1px solid ${coachPanel ? T.blueLight + '66' : T.border}`,
              borderRadius: 10, padding: '6px 11px', cursor: 'pointer',
              fontSize: 12, fontWeight: 700,
              color: coachPanel ? T.blueLight : T.muted,
            }}>
              💡 Coach
            </button>
            {helpUsedCount > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 3,
                background: T.amber + '15', border: `1px solid ${T.amber}33`,
                borderRadius: 8, padding: '4px 8px', fontSize: 10, color: T.amber }}>
                {helpUsedCount}x ayuda
              </div>
            )}
          </div>
        )}
        {/* Exam mode — no help banner */}
        {canRespond && modeCfg.noHelp && (
          <div style={{ background: `${T.rose}10`, border: `1px solid ${T.rose}33`,
            borderRadius: 10, padding: '6px 12px', marginBottom: 10,
            fontSize: 11, color: T.rose, textAlign: 'center' }}>
            📝 Modo Examen — sin ayudas ni traducción
          </div>
        )}

        {/* Live transcript preview — grows in smoothly, no popping in */}
        {isListening && interimText && (
          <div style={{ background: T.card3,
            borderTop: `1px solid ${T.rose}33`, borderRight: `1px solid ${T.rose}33`, borderBottom: `1px solid ${T.rose}33`,
            borderLeft: `3px solid ${T.rose}`,
            borderRadius: 12, padding: '8px 12px', marginBottom: 10, fontSize: 13,
            color: T.text, animation: 'screenFadeIn .18s ease both', display: 'flex', alignItems: 'baseline', gap: 6 }}>
            <span style={{ flexShrink: 0 }}>🎤</span>
            <span>{interimText}<span style={{ opacity: 0.5 }}>...</span></span>
          </div>
        )}

        {/* Voice mode */}
        {showVoice && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
            <button onClick={startVoice} className={`mic-button${isListening ? ' listening' : ''}`}
              style={isListening ? {
                animation: 'none', // live mic level drives the glow instead of the CSS keyframe
                transform: `scale(${1 + micLevel * 0.18})`,
                boxShadow: `0 0 ${28 + micLevel * 50}px rgba(239,68,68,${0.45 + micLevel * 0.4})`,
                transition: 'transform 60ms linear, box-shadow 60ms linear',
              } : undefined}>
              {isListening ? '⏹' : '🎙️'}
            </button>
            {isListening
              ? <div style={{ fontSize: 12, color: 'var(--red)', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                  👂 Listening... {Math.floor(listenElapsedSec / 60)}:{(listenElapsedSec % 60).toString().padStart(2, '0')}
                </div>
              : <div className="small muted">Toca para hablar en inglés</div>}
            {!modeCfg.voiceOnly && (
              <button onClick={() => setPreferText(true)} style={{
                background: 'none', border: 'none', color: 'var(--muted)', fontSize: 11, cursor: 'pointer',
                textDecoration: 'underline',
              }}>
                ✍️ Prefiero escribir
              </button>
            )}
          </div>
        )}

        {/* Text mode */}
        {showText && (
          <div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
              <textarea
                ref={inputRef}
                value={inputText}
                onChange={e => setInputText(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(inputText, 'text'); } }}
                placeholder="Escribe tu respuesta en inglés..."
                rows={2}
                style={{
                  flex: 1, background: 'rgba(255,255,255,.05)', border: '1px solid rgba(255,255,255,.1)',
                  borderRadius: 14, padding: '11px 14px', color: 'var(--text)', fontSize: 14,
                  fontFamily: 'inherit', resize: 'none', outline: 'none',
                  lineHeight: 1.4, backdropFilter: 'blur(8px)',
                }}
              />
              <button
                onClick={() => handleSubmit(inputText, 'text')}
                disabled={!inputText.trim()}
                style={{
                  width: 46, height: 46, borderRadius: 14,
                  background: inputText.trim() ? 'linear-gradient(135deg,#7c4dff,#3b82f6)' : 'rgba(255,255,255,.06)',
                  border: 'none', color: inputText.trim() ? '#fff' : 'var(--muted)',
                  fontSize: 18, cursor: inputText.trim() ? 'pointer' : 'default',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  flexShrink: 0, boxShadow: inputText.trim() ? '0 4px 14px rgba(124,77,255,.4)' : 'none',
                }}
              >
                ↑
              </button>
            </div>
            {/* Hide voice toggle in Writing mode — it's permanently text-only */}
            {CAN_LISTEN && !modeCfg.textOnly && (
              <button onClick={() => setPreferText(false)} style={{
                background: 'none', border: 'none', color: T.muted, fontSize: 11,
                cursor: 'pointer', marginTop: 6, textDecoration: 'underline',
              }}>
                🎤 Volver a modo voz
              </button>
            )}
          </div>
        )}

        {/* Waiting state */}
        {!showVoice && !showText && (
          <div style={{ textAlign: 'center', color: T.muted, fontSize: 12, padding: '8px 0' }}>
            {phase === P.LOADING_AUDIO ? '⏳ Preparando audio...' :
             phase === P.AI_PLAYING ? `🔊 ${persona.name} está hablando...` :
             phase === P.PROCESSING ? '⏳ Procesando...' :
             phase === P.SUMMARY_LOAD ? '⏳ Generando resultados...' : ''}
          </div>
        )}
      </div>

      {/* ── SuggestPanel overlay ── */}
      {suggestPanel && (
        <SuggestPanel
          loading={suggestPanel.loading}
          data={suggestPanel.data}
          voiceName={voiceName}
          level={level}
          onClose={() => setSuggestPanel(null)}
          onUseAnswer={handleUseAnswer}
        />
      )}

      {/* ── HelpMePanel overlay ── */}
      {helpMePanel && (
        <HelpMePanel
          loading={helpMePanel.loading}
          data={helpMePanel.data}
          voiceName={voiceName}
          level={level}
          onClose={() => setHelpMePanel(null)}
          onUseAnswer={handleUseAnswer}
          onContinue={() => setPhase(P.AI_DONE)}
        />
      )}

      {/* ── CoachPanel overlay ── */}
      {coachPanel && (
        <CoachPanel
          loading={coachPanel.loading}
          data={coachPanel.data}
          voiceName={voiceName}
          onClose={() => setCoachPanel(null)}
          onUseAnswer={handleUseAnswer}
        />
      )}

      <style>{`
        @keyframes wfb {
          from { transform: scaleY(0.4); opacity: 0.6; }
          to   { transform: scaleY(1);   opacity: 1; }
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to   { transform: rotate(360deg); }
        }
        @keyframes confettifall {
          0%   { transform: translateY(-20px) rotate(0deg);   opacity: 1; }
          100% { transform: translateY(260px) rotate(720deg); opacity: 0; }
        }
        @keyframes pulse {
          0%, 100% { box-shadow: 0 0 20px rgba(244,63,94,0.4); }
          50%       { box-shadow: 0 0 35px rgba(244,63,94,0.7), 0 0 60px rgba(244,63,94,0.3); }
        }
        @keyframes bounce {
          0%, 80%, 100% { transform: scale(0); }
          40%            { transform: scale(1); }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(6px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes slideUp {
          from { transform: translateX(-50%) translateY(40px); opacity: 0; }
          to   { transform: translateX(-50%) translateY(0);    opacity: 1; }
        }
        @keyframes pulseGlow {
          0%, 100% { opacity: 0.6; }
          50%       { opacity: 1; }
        }
      `}</style>
    </div>
  );
}
