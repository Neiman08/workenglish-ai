import { useState } from 'react';
import { T, GOALS } from '../styles/tokens.js';
import { Btn, Card } from '../components/UI.jsx';

export default function OnboardingStep2({ onNext, onBack }) {
  const [goal, setGoal] = useState('');

  return (
    <div style={{ minHeight: '100vh', background: T.bg, padding: 24, overflowY: 'auto' }}>
      <div style={{ paddingTop: 50, marginBottom: 8 }}>
        <div style={{ display: 'flex', gap: 4, marginBottom: 24 }}>
          {[1, 2, 3].map(s => <div key={s} style={{ flex: 1, height: 4, borderRadius: 4, background: s <= 2 ? T.purple : T.border }} />)}
        </div>
        <div style={{ fontSize: 22, fontWeight: 800 }}>¿Cuál es tu meta principal? 🎯</div>
        <div style={{ fontSize: 14, color: T.muted, marginTop: 4 }}>Paso 2 de 3 — Esto ayuda a la IA a crear tu ruta</div>
      </div>

      {GOALS.map(g => (
        <Card key={g.id} onClick={() => setGoal(g.id)} style={{ background: goal === g.id ? T.purple + '22' : T.card, border: `1px solid ${goal === g.id ? T.purple : T.border}`, padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 14 }}>
          <span style={{ fontSize: 24 }}>{g.emoji}</span>
          <span style={{ fontWeight: goal === g.id ? 700 : 400, fontSize: 15 }}>{g.label}</span>
          {goal === g.id && <span style={{ marginLeft: 'auto', color: T.purple }}>✓</span>}
        </Card>
      ))}

      <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
        <Btn v="ghost" style={{ flex: '0 0 90px' }} onClick={onBack}>← Atrás</Btn>
        <Btn style={{ flex: 1 }} onClick={() => goal && onNext(goal)}>Continuar →</Btn>
      </div>
    </div>
  );
}
