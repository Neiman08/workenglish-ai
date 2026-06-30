import { CHARACTERS } from '../lib/voice.js';

export const PRACTICE_MODES = [
  {
    id: 'listening',
    emoji: '🎧',
    label: 'Listening',
    tagline: 'Escucha y comprende',
    desc: 'El personaje habla primero. Practica entender inglés real, americano y rápido.',
    color: '#60a5fa',
    xp: 30,
    mins: '5–8 min',
    skills: ['Comprensión', 'Vocabulario'],
    hint: 'Repite, pide traducción y luego responde.',
  },
  {
    id: 'speaking',
    emoji: '🎙️',
    label: 'Speaking',
    tagline: 'Solo voz — como una llamada real',
    desc: 'Sin teclado. Responde únicamente con el micrófono. La IA evalúa pronunciación y fluidez.',
    color: '#72e06a',
    xp: 50,
    mins: '5–10 min',
    skills: ['Pronunciación', 'Fluidez', 'Confianza'],
    hint: 'Habla claro y natural, no leas.',
  },
  {
    id: 'writing',
    emoji: '✍️',
    label: 'Writing',
    tagline: 'Escribe como lo haría un americano',
    desc: 'Sin micrófono. Escribe tu respuesta. La IA corrige gramática, vocabulario y naturalidad.',
    color: '#facc15',
    xp: 40,
    mins: '5–10 min',
    skills: ['Gramática', 'Vocabulario', 'Naturalidad'],
    hint: 'Verás 3 alternativas: formal, natural y muy americana.',
  },
  {
    id: 'reallife',
    emoji: '💬',
    label: 'Conversación Real',
    tagline: 'Simulación completa',
    desc: 'Voz y texto mezclados. El personaje improvisa. Llegan complicaciones reales.',
    color: '#a78bfa',
    xp: 60,
    mins: '10–15 min',
    skills: ['Todas las habilidades'],
    hint: 'El modo más parecido a la vida real.',
    recommended: true,
  },
  {
    id: 'exam',
    emoji: '📝',
    label: 'Examen del módulo',
    tagline: 'Demuestra tu nivel',
    desc: 'Sin ayudas, sin traducción, sin Coach. Evaluación completa. Aprueba y obtén tu certificado.',
    color: '#ff5c7a',
    xp: 100,
    mins: '15–20 min',
    skills: ['Listening', 'Speaking', 'Writing', 'Gramática'],
    isExam: true,
  },
];

export default function PracticeModeSelectorScreen({ module: mod, scenario, cat, navigate }) {
  const persona = mod?.persona || mod?.characters?.[0];
  const charData = persona ? (CHARACTERS[persona.name] || {}) : {};

  const handleBack = () => navigate('module', { module: mod, cat });
  const handleMode = (modeId) => navigate('conversation', { module: mod, scenario, cat, mode: modeId });

  return (
    <main className="app-shell page safe-bottom">

      {/* Header */}
      <header style={{ display: 'flex', alignItems: 'flex-start', gap: 14, marginBottom: 20 }}>
        <button className="icon-btn" onClick={handleBack} style={{ marginTop: 2 }}>←</button>
        <div style={{ flex: 1 }}>
          <div className="small muted" style={{ marginBottom: 4 }}>{mod?.label} · {scenario?.label}</div>
          <h1 className="h2" style={{ fontSize: 22 }}>¿Cómo quieres practicar?</h1>
          <p className="small muted" style={{ marginTop: 4, marginBottom: 0 }}>Cada modo desarrolla una habilidad diferente.</p>
        </div>
      </header>

      {/* Opening preview */}
      {scenario?.opening && (
        <div className="premium-card" style={{ padding: '12px 14px', marginBottom: 18, display: 'flex', gap: 10 }}>
          <div style={{ width: 38, height: 38, borderRadius: 12, flexShrink: 0,
            background: 'rgba(124,77,255,.2)', border: '1px solid rgba(124,77,255,.35)',
            display: 'grid', placeItems: 'center', fontSize: 20 }}>
            {charData.emoji || persona?.avatar || '🧑'}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="small" style={{ color: '#a78bfa', fontWeight: 700, marginBottom: 3 }}>
              {persona?.name || 'Personaje'} dirá:
            </div>
            <div className="small muted" style={{ fontStyle: 'italic', lineHeight: 1.5 }}>
              "{scenario.opening.slice(0, 90)}{scenario.opening.length > 90 ? '...' : ''}"
            </div>
          </div>
        </div>
      )}

      {/* Mode cards */}
      <section className="stack">
        {PRACTICE_MODES.map(m => (
          <button
            key={m.id}
            onClick={() => handleMode(m.id)}
            className="premium-card card-hover"
            style={{
              width: '100%', padding: 18, textAlign: 'left', color: 'white',
              position: 'relative',
              borderColor: m.recommended ? m.color + '55' : undefined,
              boxShadow: m.recommended ? `0 4px 24px ${m.color}22` : undefined,
            }}
          >
            {m.recommended && (
              <div style={{ position: 'absolute', top: -1, right: 16,
                background: m.color, color: '#fff',
                fontSize: 9, fontWeight: 800, padding: '3px 9px',
                borderRadius: '0 0 8px 8px', letterSpacing: 0.5 }}>
                RECOMENDADO
              </div>
            )}

            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div style={{ width: 64, height: 64, borderRadius: 22, flexShrink: 0,
                display: 'grid', placeItems: 'center', fontSize: 32,
                background: `linear-gradient(135deg,${m.color}30,rgba(59,130,246,.14))`,
                border: `1px solid ${m.color}30`,
              }}>
                {m.emoji}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                  <span style={{ fontWeight: 900, fontSize: 17 }}>{m.label}</span>
                  {m.isExam && (
                    <span style={{ fontSize: 9, fontWeight: 800, color: m.color,
                      background: m.color + '18', border: `1px solid ${m.color}33`,
                      borderRadius: 6, padding: '2px 6px' }}>CERTIFICADO</span>
                  )}
                </div>
                <div style={{ fontSize: 12, color: m.color, fontWeight: 700, marginBottom: 4 }}>{m.tagline}</div>
                <div className="small muted" style={{ lineHeight: 1.4 }}>{m.desc}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                  {m.skills.map(s => (
                    <span key={s} style={{ fontSize: 9, color: m.color, background: m.color + '15',
                      border: `1px solid ${m.color}30`, borderRadius: 6, padding: '2px 7px', fontWeight: 700 }}>
                      {s}
                    </span>
                  ))}
                  <span className="small muted">·</span>
                  <span style={{ fontSize: 9, color: 'var(--yellow)', fontWeight: 700 }}>+{m.xp} XP</span>
                  <span className="small muted">·</span>
                  <span className="small muted">{m.mins}</span>
                </div>
              </div>
              <div style={{ fontSize: 18, color: 'var(--muted)', flexShrink: 0 }}>›</div>
            </div>
          </button>
        ))}
      </section>
    </main>
  );
}
