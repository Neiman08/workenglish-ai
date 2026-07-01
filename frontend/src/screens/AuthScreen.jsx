import { useState } from 'react';
import { T } from '../styles/tokens.js';
import { auth as authApi, token as tokenStore } from '../lib/api.js';

const FEATURES = [
  { emoji: '🎙️', text: 'Conversaciones reales con IA' },
  { emoji: '🧠', text: 'Te corrige con explicaciones' },
  { emoji: '🏆', text: 'Progreso gamificado' },
  { emoji: '🇺🇸', text: 'Inglés para la vida en EE.UU.' },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ email: '', name: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState(null);

  const submit = async () => {
    setError('');

    if (mode === 'register' && !form.name.trim()) {
      console.warn('[AuthScreen] validación falló en: name');
      setError('Revisa tu nombre, correo o contraseña.');
      return;
    }
    if (!EMAIL_RE.test(form.email.trim())) {
      console.warn('[AuthScreen] validación falló en: email');
      setError('Revisa tu nombre, correo o contraseña.');
      return;
    }
    if (form.password.length < 6) {
      console.warn('[AuthScreen] validación falló en: password');
      setError('Revisa tu nombre, correo o contraseña.');
      return;
    }

    setLoading(true);
    try {
      const data = mode === 'login'
        ? await authApi.login({ email: form.email.trim(), password: form.password })
        : await authApi.register({ email: form.email.trim(), password: form.password, name: form.name.trim() });
      tokenStore.set(data.token);
      onAuth(data.user, mode === 'register');
    } catch (err) {
      console.error('[AuthScreen] fallo en submit:', err.message);
      setError(err.message);
    }
    setLoading(false);
  };

  const inputStyle = (field) => ({
    width: '100%', boxSizing: 'border-box',
    background: focused === field ? 'rgba(124,58,237,0.08)' : T.card,
    border: `1.5px solid ${focused === field ? T.purple : error ? T.rose + '66' : T.border}`,
    borderRadius: 14, padding: '14px 16px',
    color: T.text, fontSize: 15, outline: 'none',
    marginBottom: 10, transition: 'border-color 0.2s, background 0.2s',
    fontFamily: 'inherit',
  });

  return (
    <div style={{ minHeight: '100vh', background: T.bg, display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>

      {/* Top glow */}
      <div style={{ position: 'fixed', top: 0, left: 0, right: 0, height: 350,
        background: 'radial-gradient(ellipse at 50% -20%,rgba(124,58,237,0.28) 0%,transparent 70%)',
        pointerEvents: 'none', zIndex: 0 }} />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'center', padding: '40px 24px 32px', position: 'relative', zIndex: 1 }}>

        {/* Brand */}
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{ fontSize: 64, marginBottom: 10, filter: 'drop-shadow(0 0 20px rgba(124,58,237,0.6))' }}>🗽</div>
          <h1 style={{ fontSize: 30, fontWeight: 900, margin: 0, marginBottom: 6,
            background: 'linear-gradient(135deg,#a78bfa,#60a5fa)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            WorkEnglish AI
          </h1>
          <p style={{ color: T.muted, margin: 0, fontSize: 14, lineHeight: 1.5, maxWidth: 260 }}>
            La app de inglés real para vivir,{'\n'}trabajar e inmigrar en los EE.UU.
          </p>
        </div>

        {/* Features row */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, width: '100%',
          maxWidth: 340, marginBottom: 28 }}>
          {FEATURES.map(f => (
            <div key={f.text} style={{ background: T.card, border: `1px solid ${T.border}`,
              borderRadius: 12, padding: '10px 12px', display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 18, flexShrink: 0 }}>{f.emoji}</span>
              <span style={{ fontSize: 11, color: T.textSoft, lineHeight: 1.3 }}>{f.text}</span>
            </div>
          ))}
        </div>

        {/* Auth card */}
        <div style={{ width: '100%', maxWidth: 340,
          background: T.card, border: `1px solid ${T.border}`,
          borderRadius: 24, padding: '24px 20px', boxShadow: '0 20px 60px rgba(0,0,0,0.4)' }}>

          {/* Tab switcher */}
          <div style={{ display: 'flex', background: T.card2, borderRadius: 14, padding: 4, marginBottom: 20 }}>
            {['login', 'register'].map(m => (
              <button key={m} onClick={() => { setMode(m); setError(''); }} style={{
                flex: 1, padding: '10px',
                background: mode === m ? T.g1 : 'transparent',
                border: 'none', borderRadius: 11,
                color: mode === m ? '#fff' : T.muted,
                fontWeight: 700, cursor: 'pointer', fontSize: 14,
                transition: 'all 0.2s',
              }}>
                {m === 'login' ? 'Entrar' : 'Registrarse'}
              </button>
            ))}
          </div>

          {mode === 'register' && (
            <input
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="Tu nombre completo"
              onFocus={() => setFocused('name')}
              onBlur={() => setFocused(null)}
              style={inputStyle('name')}
            />
          )}

          <input
            value={form.email}
            onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
            type="email"
            placeholder="Email"
            onFocus={() => setFocused('email')}
            onBlur={() => setFocused(null)}
            style={inputStyle('email')}
          />

          <input
            value={form.password}
            onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
            type="password"
            placeholder="Contraseña"
            onFocus={() => setFocused('password')}
            onBlur={() => setFocused(null)}
            onKeyDown={e => e.key === 'Enter' && submit()}
            style={inputStyle('password')}
          />

          {error && (
            <div style={{
              background: `${T.rose}15`, border: `1px solid ${T.rose}44`,
              borderRadius: 12, padding: '10px 14px', color: '#fca5a5',
              fontSize: 13, marginBottom: 12, display: 'flex', gap: 8, alignItems: 'center',
            }}>
              <span>⚠️</span> {error}
            </div>
          )}

          <button
            onClick={submit}
            disabled={loading}
            onMouseDown={e => !loading && (e.currentTarget.style.transform = 'scale(0.97)')}
            onMouseUp={e => (e.currentTarget.style.transform = 'scale(1)')}
            style={{
              width: '100%', padding: '15px',
              background: loading ? T.card3 : 'linear-gradient(135deg,#7c3aed,#3b82f6)',
              border: 'none', borderRadius: 14,
              color: loading ? T.muted : '#fff',
              fontWeight: 800, fontSize: 16, cursor: loading ? 'not-allowed' : 'pointer',
              boxShadow: loading ? 'none' : '0 4px 24px rgba(124,58,237,0.45)',
              transition: 'all 0.2s',
            }}>
            {loading ? '⏳ Cargando...' : mode === 'login' ? 'Entrar →' : 'Crear cuenta →'}
          </button>

          <div style={{ textAlign: 'center', marginTop: 14, color: T.muted, fontSize: 13 }}>
            {mode === 'login' ? '¿No tienes cuenta? ' : '¿Ya tienes cuenta? '}
            <span onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}
              style={{ color: T.purpleLight, cursor: 'pointer', fontWeight: 700 }}>
              {mode === 'login' ? 'Regístrate gratis' : 'Entra aquí'}
            </span>
          </div>
        </div>

        {/* Social proof */}
        <div style={{ marginTop: 20, textAlign: 'center' }}>
          <div style={{ fontSize: 11, color: T.muted }}>
            🔒 100% gratis para empezar · Sin tarjeta de crédito
          </div>
        </div>
      </div>
    </div>
  );
}
