import { useState } from 'react';
import { MODULES_BY_CATEGORY } from '../data/modules.js';
import { CHARACTERS, ACCENT_LABELS } from '../lib/voice.js';
import TeacherAvatar from '../components/TeacherAvatar.jsx';

export function PlaceholderScreen({ title, emoji, note }) {
  return (
    <main className="app-shell page safe-bottom">
      <div style={{ paddingTop: 40, fontSize: 22, fontWeight: 800, marginBottom: 20 }}>{emoji} {title}</div>
      <div className="premium-card" style={{ textAlign: 'center', padding: 40 }}>
        <div style={{ fontSize: 40, marginBottom: 12 }}>🚧</div>
        <div style={{ fontWeight: 700, marginBottom: 8 }}>Próximamente</div>
        <div className="muted small">{note}</div>
      </div>
    </main>
  );
}

const CAT_CONFIG = {
  trabajo:     { color: '#2563eb', tip: 'Prepárate para el mundo laboral en inglés' },
  vida_diaria: { color: '#0ea5e9', tip: 'Inglés para el día a día en USA' },
  viajes:      { color: '#f59e0b', tip: 'Comunícate con confianza al viajar' },
  relaciones:  { color: '#ec4899', tip: 'Inglés para relaciones y familia' },
  inmigracion: { color: '#8b5cf6', tip: 'Inglés para trámites y oficinas' },
  ciudadania:  { color: '#f43f5e', tip: '100 preguntas para la entrevista de ciudadanía' },
};

const DIFF_MAP = {
  A0: { label: 'Principiante', color: '#72e06a' },
  A1: { label: 'Básico',       color: '#72e06a' },
  A2: { label: 'Elemental',    color: '#60a5fa' },
  B1: { label: 'Intermedio',   color: '#facc15' },
  B2: { label: 'Avanzado',     color: '#f43f5e' },
};

function DiffBadge({ level }) {
  const d = DIFF_MAP[level] || DIFF_MAP.A2;
  return (
    <span style={{ background: d.color + '22', color: d.color, border: `1px solid ${d.color}44`,
      borderRadius: 6, padding: '2px 8px', fontSize: 10, fontWeight: 700 }}>
      {d.label}
    </span>
  );
}

// ── Category Screen ───────────────────────────────────────────
export function CategoryScreen({ cat, navigate }) {
  const data = MODULES_BY_CATEGORY[cat?.id];
  const modules = data?.modules || [];
  const meta = CAT_CONFIG[cat?.id] || { color: '#7c4dff', tip: '' };
  const accent = meta.color;

  return (
    <main className="app-shell page safe-bottom">

      {/* Header */}
      <header style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 24 }}>
        <button className="icon-btn" onClick={() => navigate('dashboard')}>←</button>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 28 }}>{cat?.emoji}</span>
            <h1 className="h2" style={{ fontSize: 22 }}>{cat?.label}</h1>
          </div>
          <p className="small muted" style={{ marginTop: 4, marginBottom: 0 }}>{meta.tip}</p>
        </div>
      </header>

      {/* Module count badge */}
      <div style={{ marginBottom: 16 }}>
        <span style={{ background: accent + '18', border: `1px solid ${accent}33`,
          borderRadius: 20, padding: '5px 14px', fontSize: 11, fontWeight: 700, color: accent }}>
          {modules.length} módulos disponibles
        </span>
      </div>

      {/* Modules */}
      <section className="stack">
        {modules.length === 0 && (
          <div className="premium-card" style={{ textAlign: 'center', padding: 32 }}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>🚀</div>
            <div style={{ fontWeight: 700 }}>Módulos próximamente</div>
            <div className="muted small" style={{ marginTop: 4 }}>Esta categoría estará disponible muy pronto.</div>
          </div>
        )}

        {modules.map(mod => {
          const persona = mod.persona || mod.characters?.[0];
          const charData = persona ? (CHARACTERS[persona.name] || {}) : {};
          return (
            <button
              key={mod.id}
              onClick={() => navigate('module', { module: mod, cat })}
              className="premium-card card-hover"
              style={{
                width: '100%', padding: 16, textAlign: 'left', color: 'white',
                background: `linear-gradient(90deg, ${accent}22, rgba(15,30,52,.95))`,
                borderColor: `${accent}25`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{ width: 52, height: 52, borderRadius: 16, flexShrink: 0,
                  background: accent + '25', border: `1px solid ${accent}40`,
                  display: 'grid', placeItems: 'center', fontSize: 26 }}>
                  {mod.emoji}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 800, fontSize: 15, marginBottom: 3 }}>{mod.label}</div>
                  <div className="small muted" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginBottom: 6 }}>
                    {mod.description}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    {mod.level && <DiffBadge level={mod.level} />}
                    <span className="small muted">{(mod.scenarios || []).length} escenarios</span>
                    {persona && (
                      <span className="small muted">· {charData.emoji || persona.avatar} {persona.name}</span>
                    )}
                  </div>
                </div>
                <div style={{ fontSize: 18, color: accent, flexShrink: 0 }}>›</div>
              </div>
            </button>
          );
        })}
      </section>
    </main>
  );
}

// ── Module Screen ─────────────────────────────────────────────
export function ModuleScreen({ module: mod, cat, navigate }) {
  const [selectedPersona, setSelectedPersona] = useState(null);
  const meta = CAT_CONFIG[cat?.id] || { color: '#7c4dff' };
  const accent = meta.color;
  const scenarios = mod.scenarios || [];
  const hasMultiChar = mod.characters?.length > 1;

  return (
    <main className="app-shell page safe-bottom">

      {/* Header */}
      <header style={{ display: 'flex', alignItems: 'flex-start', gap: 14, marginBottom: 22 }}>
        <button className="icon-btn" onClick={() => navigate('category', { cat })} style={{ marginTop: 2 }}>←</button>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 36, marginBottom: 4 }}>{mod.emoji}</div>
          <h1 className="h2" style={{ fontSize: 20, marginBottom: 6 }}>{mod.label}</h1>
          <p className="small muted" style={{ marginBottom: 8 }}>{mod.description}</p>
          {mod.level && <DiffBadge level={mod.level} />}
        </div>
      </header>

      {/* Objectives */}
      {mod.objectives?.length > 0 && (
        <div className="premium-card" style={{ padding: '14px 16px', marginBottom: 14 }}>
          <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--muted)', marginBottom: 10, letterSpacing: 0.8 }}>
            🎯 QUÉ APRENDERÁS
          </div>
          {mod.objectives.map((obj, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginBottom: 6 }}>
              <span style={{ color: accent, fontSize: 12, marginTop: 1, flexShrink: 0 }}>✓</span>
              <span className="small" style={{ color: 'var(--muted)', lineHeight: 1.4 }}>{obj}</span>
            </div>
          ))}
        </div>
      )}

      {/* Character(s) */}
      {hasMultiChar ? (
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--muted)', marginBottom: 10, letterSpacing: 0.8 }}>
            👥 ELIGE TU PERSONAJE
          </div>
          <div style={{ display: 'flex', gap: 10, overflowX: 'auto', paddingBottom: 4 }}>
            {mod.characters.map(char => {
              const cd = CHARACTERS[char.name] || {};
              const isSelected = selectedPersona?.name === char.name;
              return (
                <button key={char.name}
                  onClick={() => setSelectedPersona(isSelected ? null : char)}
                  className="premium-card"
                  style={{
                    background: isSelected ? `${accent}20` : undefined,
                    borderColor: isSelected ? accent + '66' : undefined,
                    borderRadius: 16, padding: '12px 14px', minWidth: 128, flexShrink: 0,
                    textAlign: 'center', cursor: 'pointer', color: 'white',
                    transition: 'all .2s',
                  }}>
                  <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 6 }}>
                    <TeacherAvatar photo={cd.photo} emoji={cd.emoji || char.avatar} size={40} />
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 12, color: isSelected ? accent : 'var(--text)' }}>{char.name}</div>
                  {cd.rating && (
                    <div style={{ fontSize: 10, color: '#facc15', fontWeight: 700, marginTop: 1 }}>⭐ {cd.rating}</div>
                  )}
                  <div className="small muted" style={{ marginTop: 2, lineHeight: 1.3 }}>{cd.specialty || char.description}</div>
                </button>
              );
            })}
          </div>
        </div>
      ) : mod.persona && (
        <div className="premium-card" style={{ padding: '14px 16px', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 12, borderColor: `${accent}33`, background: `linear-gradient(90deg,${accent}12,rgba(15,30,52,.92))` }}>
          <TeacherAvatar photo={(CHARACTERS[mod.persona.name] || {}).photo} emoji={(CHARACTERS[mod.persona.name] || {}).emoji || mod.persona.avatar} size={46} />
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div style={{ fontWeight: 800, fontSize: 14 }}>{mod.persona.name}</div>
              {(CHARACTERS[mod.persona.name] || {}).rating && (
                <span style={{ fontSize: 11, color: '#facc15', fontWeight: 700 }}>⭐ {(CHARACTERS[mod.persona.name] || {}).rating}</span>
              )}
            </div>
            <div className="small muted">{(CHARACTERS[mod.persona.name] || {}).specialty || mod.persona.role}</div>
            <div style={{ fontSize: 11, color: accent, marginTop: 2 }}>
              {ACCENT_LABELS[(CHARACTERS[mod.persona.name] || {}).accent] || 'Inglés americano nativo'}
            </div>
          </div>
        </div>
      )}

      {/* Scenarios */}
      <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--muted)', marginBottom: 12, letterSpacing: 0.8 }}>
        🎭 ELIGE UN ESCENARIO
      </div>

      <section className="stack">
        {scenarios.map((sc, i) => (
          <button
            key={sc.id}
            onClick={() => navigate('practice-mode', { module: mod, scenario: sc, cat })}
            className="premium-card card-hover"
            style={{ width: '100%', padding: '14px 16px', textAlign: 'left', color: 'white' }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
              <div style={{ width: 32, height: 32, borderRadius: '50%',
                background: accent + '22', border: `2px solid ${accent}44`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 13, fontWeight: 800, color: accent, flexShrink: 0 }}>
                {i + 1}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>{sc.label}</div>
                {sc.opening && (
                  <div className="small muted" style={{ fontStyle: 'italic', lineHeight: 1.4,
                    borderLeft: `2px solid ${accent}44`, paddingLeft: 8 }}>
                    "{sc.opening.slice(0, 80)}{sc.opening.length > 80 ? '...' : ''}"
                  </div>
                )}
              </div>
              <div style={{ fontSize: 16, color: accent, flexShrink: 0 }}>›</div>
            </div>
          </button>
        ))}

        {scenarios.length === 0 && (
          <div className="premium-card" style={{ textAlign: 'center', padding: 24 }}>
            <div className="muted small">No hay escenarios disponibles aún.</div>
          </div>
        )}
      </section>
    </main>
  );
}

// ── Profile Screen ────────────────────────────────────────────
import { T } from '../styles/tokens.js';
import { Btn, Pill, Ring } from '../components/UI.jsx';

export function ProfileScreen({ user, dashData, onLogout }) {
  const stats = dashData?.stats;
  const xp = stats?.xp_total || 0;

  const XP_LEVELS = [
    { level: 1, name: 'Principiante', minXP: 0,    maxXP: 200 },
    { level: 2, name: 'Básico',       minXP: 200,  maxXP: 500 },
    { level: 3, name: 'Intermedio',   minXP: 500,  maxXP: 1200 },
    { level: 4, name: 'Avanzado',     minXP: 1200, maxXP: 3000 },
    { level: 5, name: 'Experto',      minXP: 3000, maxXP: 99999 },
  ];
  const lvl = XP_LEVELS.slice().reverse().find(l => xp >= l.minXP) || XP_LEVELS[0];
  const next = XP_LEVELS.find(l => l.level === lvl.level + 1);
  const pct = next ? Math.min(100, Math.round((xp - lvl.minXP) / (next.minXP - lvl.minXP) * 100)) : 100;

  const statRows = [
    { emoji: '⭐', label: 'XP Total',           val: `${xp}` },
    { emoji: '💬', label: 'Conversaciones',      val: `${stats?.conversations_total || 0}` },
    { emoji: '🔥', label: 'Racha actual',        val: `${stats?.streak_days || 0} días` },
    { emoji: '📚', label: 'Palabras aprendidas', val: `${stats?.words_learned || 0}` },
    { emoji: '📊', label: 'Promedio de score',   val: stats?.avg_score ? `${stats.avg_score}%` : '—' },
    { emoji: '⏱️', label: 'Tiempo total',        val: stats?.total_secs ? `${Math.round(stats.total_secs / 60)} min` : '—' },
  ];

  return (
    <main className="app-shell page safe-bottom">

      {/* Profile hero */}
      <div style={{ textAlign: 'center', paddingTop: 20, marginBottom: 24 }}>
        <div style={{ position: 'relative', display: 'inline-block', marginBottom: 14 }}>
          <div style={{ width: 84, height: 84, borderRadius: '50%',
            background: 'linear-gradient(135deg,#7c4dff,#3b82f6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 42, boxShadow: '0 0 30px rgba(124,77,255,0.4)' }}>
            {user?.name?.[0]?.toUpperCase() || '👤'}
          </div>
          <div style={{ position: 'absolute', bottom: 2, right: 2, background: 'var(--green)',
            borderRadius: '50%', width: 20, height: 20, border: '2px solid #050b18',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10 }}>✓</div>
        </div>
        <div style={{ fontWeight: 900, fontSize: 22 }}>{user?.name}</div>
        <div className="muted small" style={{ marginTop: 2 }}>{user?.email}</div>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 10, flexWrap: 'wrap' }}>
          <Pill color={T.amber}>{user?.level || 'A2'}</Pill>
          <Pill color={T.purple}>{lvl.name}</Pill>
          {user?.country && <Pill color={T.blueLight}>{user.country}</Pill>}
        </div>
      </div>

      {/* XP ring + progress */}
      <div className="premium-card" style={{ padding: '16px 18px', marginBottom: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: 14 }}>Nivel {lvl.level} — {lvl.name}</div>
            <div className="small muted">{next ? `${next.minXP - xp} XP para ${next.name}` : '¡Nivel máximo!'}</div>
          </div>
          <Ring pct={pct} size={56} color={T.purple}>
            <span style={{ fontSize: 9, fontWeight: 800, color: T.purple }}>{pct}%</span>
          </Ring>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${pct}%` }} />
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid-2" style={{ marginBottom: 14 }}>
        {statRows.map(s => (
          <div key={s.label} className="premium-card" style={{ padding: 14, textAlign: 'center' }}>
            <div style={{ fontSize: 22, marginBottom: 4 }}>{s.emoji}</div>
            <div style={{ fontSize: 18, fontWeight: 800 }}>{s.val}</div>
            <div className="small muted" style={{ marginTop: 2 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Account info */}
      <div className="premium-card" style={{ padding: '14px 18px', marginBottom: 14 }}>
        <div style={{ fontSize: 10, fontWeight: 800, color: 'var(--muted)', marginBottom: 10, letterSpacing: 0.8 }}>CUENTA</div>
        {[
          { label: 'Email', val: user?.email },
          { label: 'Plan',  val: user?.plan === 'free' ? '🆓 Gratuito' : '⭐ Premium' },
          { label: 'Idioma nativo', val: user?.native_language || 'Español' },
        ].map(r => (
          <div key={r.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 0', borderBottom: '1px solid rgba(255,255,255,.06)' }}>
            <span className="muted small">{r.label}</span>
            <span style={{ fontWeight: 600, fontSize: 13 }}>{r.val}</span>
          </div>
        ))}
      </div>

      <Btn v="danger" onClick={onLogout} style={{ marginTop: 4 }}>Cerrar sesión</Btn>
    </main>
  );
}
