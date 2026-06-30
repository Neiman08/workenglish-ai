// ================================================================
// CertificateScreen — Certificado premium de módulo completado
// ================================================================

const MODULE_CERTIFICATES = {
  uber_lyft:           { title: 'Uber / Lyft English',         emoji: '🚗', color: '#2563eb', desc: 'Domina conversaciones reales con pasajeros americanos' },
  amazon_flex:         { title: 'Amazon Flex English',          emoji: '📦', color: '#f59e0b', desc: 'Comunicación efectiva en entregas y logística' },
  seguros:             { title: 'Insurance Sales English',       emoji: '🛡️', color: '#7c4dff', desc: 'Vocabulario y conversación para ventas de seguros' },
  restaurante_trabajo: { title: 'Restaurant English',           emoji: '🍽️', color: '#10b981', desc: 'Inglés para trabajo en restaurantes americanos' },
  construccion:        { title: 'Construction English',          emoji: '🏗️', color: '#f97316', desc: 'Comunicación en obras y sitios de construcción' },
  limpieza:            { title: 'Cleaning Service English',      emoji: '🧹', color: '#0ea5e9', desc: 'Inglés profesional para servicios de limpieza' },
  hoteles:             { title: 'Hotel English',                 emoji: '🏨', color: '#8b5cf6', desc: 'Hospitalidad y servicio al cliente en hoteles' },
  entrevistas:         { title: 'Job Interview English',         emoji: '👔', color: '#ec4899', desc: 'Entrevistas de trabajo exitosas en inglés' },
  banco:               { title: 'Banking English',               emoji: '🏦', color: '#1d4ed8', desc: 'Transacciones bancarias y servicios financieros' },
  uscis:               { title: 'USCIS Interview Ready',         emoji: '🗽', color: '#f43f5e', desc: 'Preparado para la entrevista de ciudadanía' },
  daily_life:          { title: 'Daily Life English',            emoji: '🏡', color: '#10b981', desc: 'Inglés para la vida cotidiana en Estados Unidos' },
};

function getModuleCert(moduleId) {
  return MODULE_CERTIFICATES[moduleId] || {
    title: 'English Module Completed',
    emoji: '🎓',
    color: '#7c4dff',
    desc: 'Conversación en inglés completada',
  };
}

export default function CertificateScreen({ module: mod, user, score = 85, navigate }) {
  const cert = getModuleCert(mod?.id);
  const today = new Date().toLocaleDateString('es-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const level = user?.level || 'A2';
  const stars = score >= 90 ? 3 : score >= 75 ? 2 : 1;

  // Simple verification code
  const verifyCode = `WE-${(mod?.id || 'MOD').toUpperCase().slice(0,4)}-${score}-${new Date().getFullYear()}`;

  return (
    <main className="app-shell page safe-bottom">

      {/* Header */}
      <header style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 24 }}>
        <button className="icon-btn" onClick={() => navigate('dashboard')}>←</button>
        <h1 className="h2" style={{ fontSize: 22 }}>🎓 Certificado</h1>
      </header>

      {/* Certificate card */}
      <div id="certificate" style={{
        background: `linear-gradient(145deg, #07101f, #0d1a30)`,
        border: `2px solid ${cert.color}55`,
        borderRadius: 28,
        padding: '30px 22px',
        textAlign: 'center',
        position: 'relative',
        overflow: 'hidden',
        marginBottom: 16,
        boxShadow: `0 24px 60px rgba(0,0,0,.5), 0 0 80px ${cert.color}15`,
      }}>
        {/* Radial glow background */}
        <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(circle at 50% 0%, ${cert.color}12, transparent 65%)`, pointerEvents: 'none' }} />

        {/* Corner decorations */}
        {[['top:14px','left:14px','borderRight:none','borderBottom:none','borderRadius:4px 0 0 0'],
          ['top:14px','right:14px','borderLeft:none','borderBottom:none','borderRadius:0 4px 0 0'],
          ['bottom:14px','left:14px','borderRight:none','borderTop:none','borderRadius:0 0 0 4px'],
          ['bottom:14px','right:14px','borderLeft:none','borderTop:none','borderRadius:0 0 4px 0']
        ].map((props, i) => {
          const s = Object.fromEntries(props.map(p => { const [k,...v] = p.split(':'); return [k.trim(), v.join(':').trim()]; }));
          return <div key={i} style={{ position:'absolute', width:36, height:36, border:`2px solid ${cert.color}44`, ...s }} />;
        })}

        {/* Header text */}
        <div style={{ fontSize: 9, letterSpacing: 3.5, color: cert.color, fontWeight: 700,
          textTransform: 'uppercase', marginBottom: 18 }}>
          WorkEnglish AI · Certificate of Completion
        </div>

        {/* Module emoji */}
        <div style={{ fontSize: 60, marginBottom: 14,
          filter: `drop-shadow(0 0 22px ${cert.color}88)` }}>
          {cert.emoji}
        </div>

        {/* Stars */}
        <div style={{ marginBottom: 14, fontSize: 26, letterSpacing: 6 }}>
          {[...Array(3)].map((_, i) => (
            <span key={i} style={{ color: i < stars ? '#facc15' : 'rgba(255,255,255,.12)' }}>★</span>
          ))}
        </div>

        {/* Module title */}
        <div style={{ fontSize: 21, fontWeight: 900, color: '#fff', marginBottom: 4, lineHeight: 1.2 }}>
          {cert.title}
        </div>
        <div className="small muted" style={{ marginBottom: 22, lineHeight: 1.5 }}>{cert.desc}</div>

        {/* Divider */}
        <div style={{ height: 1, background: `linear-gradient(90deg,transparent,${cert.color}55,transparent)`, marginBottom: 22 }} />

        {/* Student info */}
        <div className="small muted" style={{ marginBottom: 4 }}>This certifies that</div>
        <div style={{ fontSize: 22, fontWeight: 900, color: cert.color, marginBottom: 4 }}>
          {user?.name || 'Student'}
        </div>
        <div className="small muted" style={{ marginBottom: 22 }}>
          has successfully completed this English module
        </div>

        {/* Score + Level */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 16, marginBottom: 22 }}>
          <div style={{ background: cert.color + '22', border: `1px solid ${cert.color}44`,
            borderRadius: 16, padding: '12px 22px', textAlign: 'center' }}>
            <div style={{ fontSize: 24, fontWeight: 900, color: cert.color }}>{score}%</div>
            <div className="small muted">Score final</div>
          </div>
          <div style={{ background: 'rgba(250,204,21,.15)', border: '1px solid rgba(250,204,21,.3)',
            borderRadius: 16, padding: '12px 22px', textAlign: 'center' }}>
            <div style={{ fontSize: 24, fontWeight: 900, color: '#facc15' }}>{level}</div>
            <div className="small muted">Nivel CEFR</div>
          </div>
        </div>

        {/* Date + verify code */}
        <div className="small muted" style={{ marginBottom: 8 }}>{today}</div>
        <div style={{ fontSize: 10, color: cert.color, fontWeight: 700, letterSpacing: 1.5,
          background: cert.color + '12', border: `1px solid ${cert.color}30`,
          borderRadius: 8, padding: '4px 12px', display: 'inline-block', marginBottom: 18 }}>
          {verifyCode}
        </div>

        {/* Footer */}
        <div style={{ borderTop: '1px solid rgba(255,255,255,.07)', paddingTop: 14,
          display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: 11, color: '#a78bfa' }}>WorkEnglish AI</div>
            <div style={{ fontSize: 10, color: 'var(--muted)' }}>AI-Powered Language Coach</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontWeight: 800, fontSize: 11, color: 'var(--green)' }}>✓ Verified</div>
            <div style={{ fontSize: 10, color: 'var(--muted)' }}>AI Assessment</div>
          </div>
        </div>
      </div>

      {/* Share tip */}
      <div className="premium-card" style={{ padding: '12px 16px', marginBottom: 16, textAlign: 'center' }}>
        <div className="small muted">
          📸 Toma una captura de pantalla para guardar tu certificado
        </div>
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <button className="primary-btn" onClick={() => navigate('learn')}>
          Seguir practicando →
        </button>
        <button className="secondary-btn" style={{ width: '100%' }} onClick={() => navigate('dashboard')}>
          Ir al inicio
        </button>
      </div>
    </main>
  );
}
