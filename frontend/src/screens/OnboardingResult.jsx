import { T } from '../styles/tokens.js';
import { Btn, Card, Ring } from '../components/UI.jsx';

const LEVEL_COLORS = { A0: T.muted, A1: T.blueLight, A2: T.green, B1: T.amber, B2: T.purpleLight, C1: T.rose };

const SKILL_LABELS = { listening: '🎧 Listening', grammar: '📝 Grammar', vocabulary: '📚 Vocabulary', speaking: '🗣️ Speaking', confidence: '💪 Confidence' };

export default function OnboardingResult({ result, onContinue }) {
  const c = LEVEL_COLORS[result.level] || T.purple;
  const firstModule = result.suggestedModules?.[0] || 'Uber/Lyft';

  return (
    <div style={{ minHeight: '100vh', background: T.bg, padding: 24, overflowY: 'auto' }}>
      <div style={{ textAlign: 'center', paddingTop: 40, marginBottom: 24 }}>
        <div style={{ fontSize: 52, marginBottom: 12 }}>🎯</div>
        <div style={{ fontSize: 14, color: T.muted, marginBottom: 4 }}>Tu nivel de inglés es</div>
        <div style={{ fontSize: 64, fontWeight: 900, color: c, textShadow: `0 0 40px ${c}66`, lineHeight: 1 }}>{result.level}</div>
        <div style={{ fontSize: 18, fontWeight: 700, color: T.textSoft, marginTop: 4 }}>{result.levelName}</div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 24 }}>
        <Ring pct={result.overallScore} size={110} stroke={10} color={c} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
        {Object.entries(result.breakdown || {}).map(([k, v]) => (
          <Card key={k} style={{ textAlign: 'center', padding: 14 }}>
            <div style={{ fontWeight: 800, fontSize: 20, color: T.blueLight }}>{v}%</div>
            <div style={{ fontSize: 10, color: T.muted, marginTop: 2 }}>{SKILL_LABELS[k] || k}</div>
          </Card>
        ))}
      </div>

      <Card style={{ background: T.purple + '11', border: `1px solid ${T.purple}33`, marginBottom: 16 }}>
        <div style={{ fontSize: 13, color: T.purpleLight, fontWeight: 700, marginBottom: 6 }}>💡 Tu ruta personalizada</div>
        <div style={{ fontSize: 14, lineHeight: 1.6 }}>{result.recommendation}</div>
      </Card>

      {result.suggestedModules?.length > 0 && (
        <Card style={{ background: `linear-gradient(135deg,${T.card},${T.green}11)`, border: `1px solid ${T.green}33`, marginBottom: 16 }}>
          <div style={{ fontSize: 12, color: T.green, fontWeight: 700, marginBottom: 8 }}>🚀 Primer módulo sugerido</div>
          <div style={{ fontWeight: 800, fontSize: 16, marginBottom: 8 }}>{firstModule}</div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {result.suggestedModules.slice(1).map(m => (
              <span key={m} style={{ background: T.card2, borderRadius: 16, padding: '4px 10px', fontSize: 11, color: T.muted }}>{m}</span>
            ))}
          </div>
        </Card>
      )}

      <Btn onClick={onContinue}>Comenzar a aprender 🚀</Btn>
    </div>
  );
}
