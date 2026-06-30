// ================================================================
// SkillsScreen — Mapa de habilidades de inglés
// ================================================================
import { T } from '../styles/tokens.js';
import { Ring, Card } from '../components/UI.jsx';

const SKILLS = [
  { key: 'listening',     label: 'Listening',      emoji: '🎧', color: T.blueLight,
    desc: 'Entender inglés hablado a velocidad natural',
    tips: ['Escucha sin leer la transcripción primero', 'Practica con velocidad Rápido 🚀', 'Repite los escenarios de audio'] },
  { key: 'speaking',      label: 'Speaking',        emoji: '🗣️', color: T.green,
    desc: 'Hablar con fluidez y naturalidad en inglés',
    tips: ['Usa el micrófono — no el teclado', 'Habla sin parar 2 min al día', 'Practica con personajes que hablan rápido'] },
  { key: 'pronunciation', label: 'Pronunciación',   emoji: '🔊', color: T.amber,
    desc: 'Claridad y acento correcto al hablar',
    tips: ['Usa 🎤 Practicar en las sugerencias', 'Escucha y repite con velocidad Lenta 🐢', 'Practica fonemas /th/, /v/, /r/'] },
  { key: 'grammar',       label: 'Gramática',        emoji: '📝', color: T.purple,
    desc: 'Uso correcto de tiempos y estructuras',
    tips: ['Revisa tus errores en el dashboard', 'Practica frases en pasado y futuro', 'Usa modo texto para escribir con cuidado'] },
  { key: 'vocabulary',    label: 'Vocabulario',      emoji: '📚', color: T.purpleLight,
    desc: 'Rango y precisión de palabras utilizadas',
    tips: ['Practica módulos diferentes', 'Aprende 5 palabras nuevas cada día', 'Usa las sugerencias para ver vocabulario nuevo'] },
  { key: 'confidence',    label: 'Confianza',        emoji: '💪', color: T.rose,
    desc: 'Seguridad al comunicarte en inglés',
    tips: ['Repite escenarios que te cuesten más', 'Usa respuestas sugeridas para ganar confianza', 'Practica sin miedo a equivocarte'] },
];

const XP_LEVELS = [
  { level: 1, name: 'Principiante', minXP: 0,    maxXP: 200,  color: T.muted,       emoji: '🌱' },
  { level: 2, name: 'Básico',       minXP: 200,  maxXP: 500,  color: T.blueLight,   emoji: '📘' },
  { level: 3, name: 'Intermedio',   minXP: 500,  maxXP: 1200, color: T.green,       emoji: '⭐' },
  { level: 4, name: 'Avanzado',     minXP: 1200, maxXP: 3000, color: T.amber,       emoji: '🏆' },
  { level: 5, name: 'Experto',      minXP: 3000, maxXP: 99999,color: T.purple,      emoji: '🚀' },
];

function getLevelInfo(xp = 0) {
  const lvl = XP_LEVELS.slice().reverse().find(l => xp >= l.minXP) || XP_LEVELS[0];
  const next = XP_LEVELS.find(l => l.level === lvl.level + 1);
  const pct = next ? Math.round((xp - lvl.minXP) / (next.minXP - lvl.minXP) * 100) : 100;
  return { ...lvl, next, pct: Math.min(pct, 100), xpToNext: next ? next.minXP - xp : 0 };
}

function ScoreRing({ skill, value }) {
  const display = value != null ? value : '—';
  const pct = value != null ? value : 0;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
      <Ring pct={pct} size={72} color={skill.color}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 13, fontWeight: 900, color: skill.color }}>
            {value != null ? `${value}%` : '—'}
          </div>
        </div>
      </Ring>
      <div style={{ fontSize: 14 }}>{skill.emoji}</div>
      <div style={{ fontSize: 11, fontWeight: 700, color: T.muted, textAlign: 'center', maxWidth: 68 }}>
        {skill.label}
      </div>
    </div>
  );
}

export default function SkillsScreen({ dashData, navigate }) {
  const stats = dashData?.stats;
  const skills = stats?.skills || {};
  const xp = stats?.xp_total || 0;
  const lvlInfo = getLevelInfo(xp);

  const hasData = Object.values(skills).some(v => v != null);

  // Weakest skill with data
  const skillsWithData = SKILLS.filter(s => skills[s.key] != null);
  const weakest = skillsWithData.sort((a, b) => (skills[a.key] || 0) - (skills[b.key] || 0))[0];

  return (
    <div style={{ padding: '0 16px 90px' }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '52px 0 20px' }}>
        <button onClick={() => navigate('dashboard')} style={{
          background: T.card2, border: `1px solid ${T.border}`, borderRadius: 12,
          width: 40, height: 40, color: T.textSoft, cursor: 'pointer',
          fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>←</button>
        <div>
          <div style={{ fontWeight: 900, fontSize: 20 }}>📊 Mis habilidades</div>
          <div style={{ fontSize: 12, color: T.muted }}>Se actualiza después de cada conversación</div>
        </div>
      </div>

      {/* XP Level card */}
      <Card style={{ background: `linear-gradient(135deg, ${lvlInfo.color}22, ${T.card})`,
        border: `1px solid ${lvlInfo.color}44` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ fontSize: 44 }}>{lvlInfo.emoji}</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 900, fontSize: 18, color: lvlInfo.color }}>
              Nivel {lvlInfo.level}: {lvlInfo.name}
            </div>
            <div style={{ fontSize: 12, color: T.muted, marginTop: 2 }}>
              {xp} XP total
              {lvlInfo.next && ` · ${lvlInfo.xpToNext} XP para ${lvlInfo.next.emoji} ${lvlInfo.next.name}`}
            </div>
            <div style={{ marginTop: 8, height: 5, background: T.border, borderRadius: 3, overflow: 'hidden' }}>
              <div style={{ width: `${lvlInfo.pct}%`, height: '100%', background: lvlInfo.color,
                borderRadius: 3, transition: 'width 1s ease', boxShadow: `0 0 8px ${lvlInfo.color}66` }} />
            </div>
          </div>
        </div>
      </Card>

      {/* Skills grid */}
      {!hasData ? (
        <Card style={{ textAlign: 'center', padding: '32px 20px' }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🎯</div>
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 8 }}>
            Completa tu primera conversación
          </div>
          <div style={{ color: T.muted, fontSize: 13, marginBottom: 20 }}>
            Tu mapa de habilidades se generará automáticamente después de cada práctica.
          </div>
          <button onClick={() => navigate('learn')} style={{
            background: T.g1, border: 'none', borderRadius: 12, padding: '12px 20px',
            color: '#fff', fontWeight: 700, fontSize: 14, cursor: 'pointer',
          }}>
            Comenzar primera conversación →
          </button>
        </Card>
      ) : (
        <>
          {/* Rings grid */}
          <Card>
            <div style={{ fontWeight: 700, fontSize: 13, color: T.muted, marginBottom: 16 }}>
              PUNTUACIONES PROMEDIO
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20 }}>
              {SKILLS.map(s => (
                <ScoreRing key={s.key} skill={s} value={skills[s.key]} />
              ))}
            </div>
          </Card>

          {/* Individual skill detail */}
          {SKILLS.map(s => {
            const val = skills[s.key];
            const label = val == null ? 'Sin datos' : val >= 85 ? 'Excelente' : val >= 70 ? 'Bien' : val >= 55 ? 'Regular' : 'Necesita práctica';
            const labelColor = val == null ? T.muted : val >= 85 ? T.green : val >= 70 ? T.amber : val >= 55 ? T.amber : T.rose;
            return (
              <div key={s.key} style={{ background: T.card, border: `1px solid ${T.border}`,
                borderRadius: 16, padding: '14px 16px', marginBottom: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                  <span style={{ fontSize: 22 }}>{s.emoji}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 800, fontSize: 14 }}>{s.label}</div>
                    <div style={{ fontSize: 11, color: T.muted }}>{s.desc}</div>
                  </div>
                  <div style={{ fontWeight: 900, fontSize: 16, color: s.color }}>
                    {val != null ? `${val}%` : '—'}
                  </div>
                </div>
                {val != null && (
                  <div style={{ height: 5, background: T.border, borderRadius: 3, overflow: 'hidden', marginBottom: 8 }}>
                    <div style={{ width: `${val}%`, height: '100%', background: s.color, borderRadius: 3,
                      transition: 'width 1s ease', boxShadow: `0 0 8px ${s.color}55` }} />
                  </div>
                )}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                  <span style={{ fontSize: 10, background: labelColor + '22', color: labelColor,
                    border: `1px solid ${labelColor}44`, borderRadius: 6, padding: '2px 8px', fontWeight: 700 }}>
                    {label}
                  </span>
                </div>
                {/* Tips */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                  {s.tips.map((tip, i) => (
                    <div key={i} style={{ fontSize: 11, color: T.muted, display: 'flex', gap: 5 }}>
                      <span style={{ color: s.color }}>›</span> {tip}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </>
      )}

      {/* Coach recommendation */}
      {weakest && (
        <Card style={{ background: T.purple + '12', border: `1px solid ${T.purple}33` }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            <div style={{ fontSize: 36 }}>👩‍🏫</div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 13, color: T.purpleLight, marginBottom: 4 }}>
                Emily — Tu coach recomienda
              </div>
              <div style={{ fontSize: 13, color: T.textSoft, lineHeight: 1.5 }}>
                Tu {weakest.label} ({skills[weakest.key]}%) necesita más atención.{' '}
                {weakest.tips[0]}. ¡Practica hoy!
              </div>
              <button onClick={() => navigate('learn')} style={{
                marginTop: 10, background: T.purple + '22', border: `1px solid ${T.purple}44`,
                borderRadius: 10, padding: '7px 14px', color: T.purpleLight,
                fontWeight: 700, fontSize: 12, cursor: 'pointer',
              }}>
                Practicar {weakest.emoji} {weakest.label} →
              </button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
