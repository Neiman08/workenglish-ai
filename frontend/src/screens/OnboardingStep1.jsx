import { useState } from 'react';
import { T, COUNTRIES } from '../styles/tokens.js';
import { Btn, Card } from '../components/UI.jsx';

const LANGUAGES = [
  { id: 'es', label: 'Español', emoji: '🇪🇸' },
  { id: 'pt', label: 'Português', emoji: '🇧🇷' },
  { id: 'ht', label: 'Kreyòl', emoji: '🇭🇹' },
  { id: 'other', label: 'Otro', emoji: '🌐' },
];

export default function OnboardingStep1({ user, onNext }) {
  const [country, setCountry] = useState('');
  const [language, setLanguage] = useState('es');
  const [step, setStep] = useState(0); // 0 = language, 1 = country

  if (step === 0) return (
    <div style={{ minHeight: '100vh', background: T.bg, padding: 24, overflowY: 'auto' }}>
      <div style={{ paddingTop: 50, marginBottom: 8 }}>
        <div style={{ display: 'flex', gap: 4, marginBottom: 24 }}>
          {[1, 2, 3].map(s => <div key={s} style={{ flex: 1, height: 4, borderRadius: 4, background: s === 1 ? T.purple : T.border }} />)}
        </div>
        <div style={{ fontSize: 22, fontWeight: 800 }}>¡Hola, {user.name}! 👋</div>
        <div style={{ fontSize: 14, color: T.muted, marginTop: 4 }}>Paso 1 de 3 — ¿Cuál es tu idioma nativo?</div>
      </div>
      {LANGUAGES.map(l => (
        <Card key={l.id} onClick={() => setLanguage(l.id)} style={{ background: language === l.id ? T.purple + '22' : T.card, border: `1px solid ${language === l.id ? T.purple : T.border}`, padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 22 }}>{l.emoji}</span>
          <span style={{ fontWeight: language === l.id ? 700 : 400 }}>{l.label}</span>
        </Card>
      ))}
      <Btn onClick={() => setStep(1)} style={{ marginTop: 12 }}>Continuar →</Btn>
    </div>
  );

  return (
    <div style={{ minHeight: '100vh', background: T.bg, padding: 24, overflowY: 'auto' }}>
      <div style={{ paddingTop: 50, marginBottom: 8 }}>
        <div style={{ display: 'flex', gap: 4, marginBottom: 24 }}>
          {[1, 2, 3].map(s => <div key={s} style={{ flex: 1, height: 4, borderRadius: 4, background: s === 1 ? T.purple : T.border }} />)}
        </div>
        <div style={{ fontSize: 22, fontWeight: 800 }}>¿De qué país eres? 🌎</div>
        <div style={{ fontSize: 14, color: T.muted, marginTop: 4 }}>Paso 1 de 3</div>
      </div>
      {COUNTRIES.map(c => (
        <Card key={c} onClick={() => setCountry(c)} style={{ background: country === c ? T.purple + '22' : T.card, border: `1px solid ${country === c ? T.purple : T.border}`, padding: '14px 16px' }}>
          <div style={{ fontWeight: country === c ? 700 : 400 }}>{c}</div>
        </Card>
      ))}
      <Btn onClick={() => country && onNext({ nativeLanguage: language, country })} style={{ marginTop: 12 }}>Continuar →</Btn>
    </div>
  );
}
