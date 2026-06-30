import { T } from '../styles/tokens.js';

const CATEGORIES = [
  { id: 'trabajo',     label: 'Trabajo',      emoji: '💼', color: '#2563eb' },
  { id: 'vida_diaria', label: 'Vida diaria',   emoji: '🏡', color: '#16a34a' },
  { id: 'viajes',      label: 'Viajes',        emoji: '✈️', color: '#7c3aed' },
  { id: 'relaciones',  label: 'Relaciones',    emoji: '❤️', color: '#be123c' },
  { id: 'inmigracion', label: 'Inmigración',   emoji: '🛂', color: '#0369a1' },
  { id: 'ciudadania',  label: 'Ciudadanía',    emoji: '🗽', color: '#dc2626' },
];

const XP_LEVELS = [
  { level: 1, name: 'Principiante', minXP: 0,    maxXP: 200  },
  { level: 2, name: 'Básico',       minXP: 200,  maxXP: 500  },
  { level: 3, name: 'Intermedio',   minXP: 500,  maxXP: 1200 },
  { level: 4, name: 'Avanzado',     minXP: 1200, maxXP: 3000 },
  { level: 5, name: 'Experto',      minXP: 3000, maxXP: 99999},
];

function getLevelInfo(xp = 0) {
  const lvl = XP_LEVELS.slice().reverse().find(l => xp >= l.minXP) || XP_LEVELS[0];
  const next = XP_LEVELS.find(l => l.level === lvl.level + 1);
  const pct = next ? Math.round((xp - lvl.minXP) / (next.minXP - lvl.minXP) * 100) : 100;
  return { ...lvl, next, pct: Math.min(pct, 100), xpToNext: next ? next.minXP - xp : 0 };
}

function getTimeGreeting() {
  const h = new Date().getHours();
  if (h >= 5  && h < 12) return '¡Buenos días';
  if (h >= 12 && h < 18) return '¡Buenas tardes';
  return '¡Buenas noches';
}

function getCoachMessage(stats, user) {
  const xp = stats?.xp_total || 0;
  const convs = stats?.conversations_total || 0;
  const streak = stats?.streak_days || 0;
  const firstName = user?.name?.split(' ')[0] || 'estudiante';
  const todayConvs = stats?.today_conversations || 0;

  if (convs === 0) return `¡Hola, ${firstName}! Soy Emily, tu coach de inglés. Comienza tu primera conversación ahora — ¡es más fácil de lo que crees!`;
  if (streak === 0) return `${firstName}, tu racha se rompió pero eso no es el fin. ¡Practica aunque sea 5 minutos hoy!`;
  if (todayConvs === 0 && streak > 0) return `¡${firstName}, llevas ${streak} día${streak>1?'s':''} de racha! 🔥 No la pierdas hoy. Una conversación es suficiente.`;
  if (todayConvs >= 2) return `¡${firstName}, ya completaste ${todayConvs} conversaciones hoy! Eso es increíble. Sigue así.`;
  return `¡${firstName}, vas muy bien con ${convs} conversación${convs>1?'es':''} completada${convs>1?'s':''}! La consistencia es la clave.`;
}

function StatCard({ icon, label, value }) {
  return (
    <div className="premium-card" style={{ padding: '14px 12px' }}>
      <div style={{ fontSize: 22, marginBottom: 4 }}>{icon}</div>
      <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 2 }}>{label}</div>
      <strong style={{ fontSize: 16, fontWeight: 800 }}>{value}</strong>
    </div>
  );
}

function CategoryCard({ title, icon, color, onClick }) {
  return (
    <button onClick={onClick} className="card-hover" style={{
      border: 'none',
      minHeight: 100,
      textAlign: 'left',
      padding: '16px 14px',
      color: 'white',
      borderRadius: 'var(--radius-lg)',
      background: `linear-gradient(135deg, ${color}dd, rgba(124,77,255,.55))`,
      boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
      display: 'flex',
      flexDirection: 'column',
      gap: 6,
    }}>
      <div style={{ fontSize: 28 }}>{icon}</div>
      <strong style={{ fontSize: 14, fontWeight: 800 }}>{title}</strong>
      <div style={{ fontSize: 11, opacity: 0.82 }}>Practicar →</div>
    </button>
  );
}

export default function DashboardScreen({ user, dashData, navigate }) {
  const stats = dashData?.stats;
  const xp = stats?.xp_total || 0;
  const lvlInfo = getLevelInfo(xp);
  const progress = lvlInfo.pct;
  const greeting = getTimeGreeting();
  const coachMsg = getCoachMessage(stats, user);
  const firstName = user?.name?.split(' ')[0] || 'Estudiante';

  return (
    <main className="app-shell page safe-bottom">

      {/* Header */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div style={{ fontWeight: 900, fontSize: 17, background: 'linear-gradient(90deg,#8b5cf6,#3b82f6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          WorkEnglish AI
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {(stats?.streak_days || 0) > 0 && (
            <div className="pill" style={{ fontSize: 11, padding: '5px 10px', background: 'rgba(251,146,60,.18)', borderColor: 'rgba(251,146,60,.35)', color: 'var(--orange)' }}>
              🔥 {stats.streak_days}d
            </div>
          )}
          <button className="icon-btn" style={{ width: 40, height: 40, fontSize: 18 }}>🔔</button>
        </div>
      </header>

      {/* Greeting */}
      <section style={{ marginBottom: 20 }}>
        <h1 className="h2">{greeting}, {firstName}! 👋</h1>
        <p className="muted small" style={{ marginTop: 6, marginBottom: 0 }}>
          {user?.level || 'A2'} · {lvlInfo.name} · {lvlInfo.xpToNext > 0 ? `+${lvlInfo.xpToNext} XP para subir` : '¡Nivel máximo!'}
        </p>
      </section>

      {/* Progress card */}
      <section className="premium-card" style={{ padding: '18px 20px', marginBottom: 14, display: 'grid', gridTemplateColumns: '110px 1fr', gap: 16, alignItems: 'center' }}>
        <div style={{
          width: 110, height: 110, borderRadius: '50%', flexShrink: 0,
          display: 'grid', placeItems: 'center',
          background: `radial-gradient(circle at center, #050b18 58%, transparent 59%), conic-gradient(#72e06a 0 ${progress}%, rgba(255,255,255,.08) ${progress}% 100%)`,
          boxShadow: '0 0 30px rgba(114,224,106,.2)',
        }}>
          <div style={{ textAlign: 'center' }}>
            <strong style={{ fontSize: 26, fontWeight: 900, color: 'var(--green)' }}>{xp}</strong>
            <div style={{ fontSize: 10, color: 'var(--muted)' }}>XP</div>
          </div>
        </div>
        <div>
          <div className="muted small" style={{ marginBottom: 4 }}>Nivel actual</div>
          <div className="h3" style={{ fontSize: 16, marginBottom: 10 }}>{lvlInfo.name}</div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>
          <p className="small muted" style={{ marginTop: 6, marginBottom: 0 }}>
            {lvlInfo.xpToNext > 0 ? `+${lvlInfo.xpToNext} XP para ${lvlInfo.next?.name}` : '¡Nivel máximo alcanzado!'}
          </p>
        </div>
      </section>

      {/* Stats grid */}
      <section className="grid-2" style={{ marginBottom: 14 }}>
        <StatCard icon="🔥" label="Racha diaria" value={`${stats?.streak_days || 0} días`} />
        <StatCard icon="⚡" label="XP hoy"       value={stats?.today_xp || 0} />
        <StatCard icon="💬" label="Conversaciones" value={stats?.conversations_total || 0} />
        <StatCard icon="⭐" label="Promedio"      value={stats?.avg_score ? `${stats.avg_score}%` : '—'} />
      </section>

      {/* Coach Emily */}
      <section className="premium-card" style={{ padding: '16px 18px', marginBottom: 14, background: 'linear-gradient(135deg,rgba(124,77,255,.14),rgba(59,130,246,.08))', borderColor: 'rgba(124,77,255,.28)' }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
          <div style={{ position: 'relative', flexShrink: 0 }}>
            <div className="avatar" style={{ width: 50, height: 50, fontSize: 28 }}>👩‍🏫</div>
            <div className="online-dot" style={{ position: 'absolute', bottom: 1, right: 1, border: '2px solid #050b18' }} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
              <span style={{ fontWeight: 800, fontSize: 13, color: '#a78bfa' }}>Emily</span>
              <span style={{ fontSize: 10, color: 'var(--green)', background: 'rgba(114,224,106,.12)', border: '1px solid rgba(114,224,106,.25)', borderRadius: 6, padding: '1px 7px', fontWeight: 700 }}>
                Coach IA • En línea
              </span>
            </div>
            <div style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.6 }}>{coachMsg}</div>
            <button onClick={() => navigate('conversations')} style={{
              marginTop: 12, background: 'rgba(124,77,255,.2)', border: '1px solid rgba(124,77,255,.35)',
              borderRadius: 12, padding: '8px 14px', color: '#fff', fontWeight: 700, fontSize: 12, cursor: 'pointer',
            }}>
              💬 Practicar ahora →
            </button>
          </div>
        </div>
      </section>

      {/* Recommended module */}
      <section style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h3 className="h3" style={{ fontSize: 17 }}>⚡ Módulo recomendado</h3>
          <button onClick={() => navigate('learn')} style={{ background: 'none', border: 0, color: '#a78bfa', fontWeight: 800, fontSize: 13, cursor: 'pointer' }}>Ver todo</button>
        </div>
        <button
          onClick={() => navigate('category', { cat: { id: 'trabajo', label: 'Trabajo', emoji: '💼' } })}
          className="premium-card card-hover"
          style={{ width: '100%', padding: '16px 18px', textAlign: 'left', color: 'white', borderColor: 'rgba(124,77,255,.28)', display: 'block' }}
        >
          <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
            <div style={{ fontSize: 38, width: 52, flexShrink: 0 }}>🚘</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 9, color: '#a78bfa', fontWeight: 800, letterSpacing: 0.8, marginBottom: 3 }}>RECOMENDADO PARA TI</div>
              <strong style={{ fontSize: 16, fontWeight: 800 }}>Uber / Lyft</strong>
              <div className="small muted" style={{ marginTop: 2, marginBottom: 8 }}>Conversaciones con pasajeros reales</div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: '35%' }} />
              </div>
            </div>
            <div className="pill" style={{ flexShrink: 0 }}>35%</div>
          </div>
        </button>
      </section>

      {/* Free practice */}
      <button onClick={() => navigate('free-practice')} className="premium-card card-hover" style={{
        width: '100%', padding: '16px 18px', marginBottom: 20,
        textAlign: 'left', color: 'white', display: 'flex', alignItems: 'center', gap: 14,
        borderColor: 'rgba(124,77,255,.3)', background: 'linear-gradient(135deg,rgba(124,77,255,.2),rgba(79,70,229,.12))',
      }}>
        <div style={{ fontSize: 36 }}>🎭</div>
        <div style={{ flex: 1 }}>
          <strong style={{ fontSize: 15, fontWeight: 800 }}>Modo libre</strong>
          <div className="small muted" style={{ marginTop: 2 }}>Practica cualquier situación real</div>
        </div>
        <div style={{ fontSize: 18, color: '#a78bfa' }}>›</div>
      </button>

      {/* Categories */}
      <section>
        <h3 className="h3" style={{ fontSize: 17, marginBottom: 14 }}>Categorías</h3>
        <div className="grid-2">
          {CATEGORIES.map(cat => (
            <CategoryCard
              key={cat.id}
              title={cat.label}
              icon={cat.emoji}
              color={cat.color}
              onClick={() => navigate(cat.id === 'ciudadania' ? 'citizenship' : 'category', { cat })}
            />
          ))}
        </div>
      </section>

    </main>
  );
}
