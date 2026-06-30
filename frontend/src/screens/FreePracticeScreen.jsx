import { useState } from 'react';
import { T } from '../styles/tokens.js';
import { ai as aiApi } from '../lib/api.js';
import { CHARACTERS } from '../lib/voice.js';

const EXAMPLES = [
  { emoji: '🚗', label: 'Uber difícil',          text: 'Un pasajero muy molesto que dice que me tardé demasiado', color: T.amber },
  { emoji: '🏥', label: 'Doctor',                 text: 'Hablar con el médico sobre un dolor de cabeza fuerte', color: T.rose },
  { emoji: '🚔', label: 'Policía',                text: 'Me para la policía y me pide el registro y licencia', color: T.blueLight },
  { emoji: '🏠', label: 'Landlord',               text: 'Mi landlord dice que tengo que pagar un aumento de renta', color: T.purple },
  { emoji: '📱', label: 'Servicio al cliente',    text: 'Llamar a AT&T por un cobro incorrecto en mi factura', color: T.green },
  { emoji: '🏦', label: 'Banco',                  text: 'Preguntar en el banco cómo enviar dinero a México', color: T.amber },
  { emoji: '👔', label: 'Jefe molesto',           text: 'Mi jefe me llama porque llegué tarde al trabajo', color: T.rose },
  { emoji: '🛒', label: 'Supermercado',           text: 'Un artículo está mal etiquetado y cobran más en caja', color: T.blueLight },
  { emoji: '💼', label: 'Entrevista de trabajo',  text: 'Entrevista para trabajar de cajero en Walmart', color: T.purple },
  { emoji: '✈️', label: 'Aeropuerto',             text: 'El agente de migración me hace preguntas en el aeropuerto', color: T.green },
];

export default function FreePracticeScreen({ user, navigate }) {
  const [situation, setSituation] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const level = user?.level || 'A2';

  const handleStart = async () => {
    if (!situation.trim() || loading) return;
    setLoading(true);
    setError('');
    try {
      const result = await aiApi.createScenario({
        situation: situation.trim(),
        level,
        category: 'general',
      });

      const charData = CHARACTERS[result.character?.name] || {};
      const freeModule = {
        id: result.scenario.id,
        label: result.scenario.label,
        emoji: '🎭',
        description: situation.trim(),
        persona: {
          name: result.character.name,
          role: result.character.role,
          avatar: charData.emoji || result.character.avatar,
        },
        systemPrompt: result.systemPrompt,
        objectives: result.objectives || [],
        isFreeMode: true,
      };

      navigate('conversation', {
        module: freeModule,
        scenario: result.scenario,
        cat: { id: 'general', label: 'Modo Libre' },
      });
    } catch {
      setError('No se pudo crear el escenario. Intenta de nuevo.');
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: T.bg, padding: '0 0 90px' }}>

      {/* Header */}
      <div style={{ position: 'relative', marginLeft: 0, marginRight: 0,
        padding: '52px 16px 24px',
        background: 'linear-gradient(180deg,rgba(124,58,237,0.18) 0%,transparent 100%)' }}>
        <button onClick={() => navigate('dashboard')} style={{
          position: 'absolute', top: 16, left: 16,
          background: `${T.card2}cc`, border: `1px solid ${T.border}`,
          borderRadius: 12, width: 38, height: 38, color: T.textSoft,
          cursor: 'pointer', fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>←</button>
        <div style={{ textAlign: 'center', paddingTop: 16 }}>
          <div style={{ fontSize: 48, marginBottom: 8 }}>🎭</div>
          <div style={{ fontWeight: 900, fontSize: 22 }}>Modo libre</div>
          <div style={{ fontSize: 13, color: T.muted, marginTop: 4 }}>Practica cualquier situación real</div>
        </div>
      </div>

      <div style={{ padding: '0 16px' }}>

        {/* How it works */}
        <div style={{ background: 'linear-gradient(135deg,rgba(59,130,246,0.12),rgba(124,58,237,0.08))',
          border: `1px solid ${T.blueLight}33`, borderRadius: 18, padding: '14px 16px', marginBottom: 20,
          display: 'flex', gap: 12, alignItems: 'center' }}>
          <div style={{ fontSize: 28, flexShrink: 0 }}>💡</div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 3 }}>¿Cómo funciona?</div>
            <div style={{ fontSize: 12, color: T.muted, lineHeight: 1.5 }}>
              Describe la situación en español. La IA crea un personaje real y abre la conversación en inglés.
            </div>
          </div>
        </div>

        {/* Examples grid */}
        <div style={{ fontWeight: 800, fontSize: 12, color: T.muted, marginBottom: 10, letterSpacing: 1 }}>
          EJEMPLOS RÁPIDOS
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 20 }}>
          {EXAMPLES.map((ex, i) => (
            <button key={i} onClick={() => setSituation(ex.text)} style={{
              background: situation === ex.text ? `${ex.color}22` : T.card,
              border: `1px solid ${situation === ex.text ? ex.color + '66' : T.border}`,
              borderRadius: 16, padding: '12px',
              cursor: 'pointer', textAlign: 'left',
              transition: 'border-color 0.2s, background 0.2s',
              display: 'flex', flexDirection: 'column', gap: 6,
            }}
              onMouseDown={e => e.currentTarget.style.transform = 'scale(0.97)'}
              onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
              onTouchStart={e => e.currentTarget.style.transform = 'scale(0.97)'}
              onTouchEnd={e => e.currentTarget.style.transform = 'scale(1)'}
            >
              <span style={{ fontSize: 24 }}>{ex.emoji}</span>
              <div style={{ fontWeight: 700, fontSize: 12, color: situation === ex.text ? ex.color : T.text }}>
                {ex.label}
              </div>
            </button>
          ))}
        </div>

        {/* Custom textarea */}
        <div style={{ fontWeight: 800, fontSize: 12, color: T.muted, marginBottom: 8, letterSpacing: 1 }}>
          O DESCRIBE TU PROPIA SITUACIÓN
        </div>
        <textarea
          value={situation}
          onChange={e => setSituation(e.target.value.slice(0, 200))}
          placeholder="Describe en español qué quieres practicar..."
          rows={3}
          style={{
            width: '100%', boxSizing: 'border-box',
            background: T.card, border: `1.5px solid ${situation ? T.purple + '66' : T.border}`,
            borderRadius: 14, padding: '12px 14px', color: T.text,
            fontSize: 14, fontFamily: 'inherit', resize: 'none', outline: 'none',
            lineHeight: 1.5, transition: 'border-color 0.2s', marginBottom: 4,
          }}
        />
        <div style={{ textAlign: 'right', fontSize: 11, color: T.muted, marginBottom: 16 }}>
          {situation.length}/200
        </div>

        {error && (
          <div style={{ background: `${T.rose}15`, border: `1px solid ${T.rose}33`,
            borderRadius: 12, padding: '10px 14px', marginBottom: 14,
            fontSize: 13, color: T.rose, display: 'flex', gap: 8, alignItems: 'center' }}>
            <span>⚠️</span> {error}
          </div>
        )}

        {/* Start button */}
        <button
          onClick={handleStart}
          disabled={!situation.trim() || loading}
          onMouseDown={e => situation.trim() && !loading && (e.currentTarget.style.transform = 'scale(0.97)')}
          onMouseUp={e => (e.currentTarget.style.transform = 'scale(1)')}
          style={{
            width: '100%',
            background: situation.trim() && !loading
              ? 'linear-gradient(135deg,#7c3aed,#3b82f6)'
              : T.card3,
            border: 'none', borderRadius: 16, padding: '17px',
            color: situation.trim() && !loading ? '#fff' : T.muted,
            fontWeight: 800, fontSize: 16,
            cursor: situation.trim() && !loading ? 'pointer' : 'default',
            boxShadow: situation.trim() && !loading ? '0 4px 24px rgba(124,58,237,0.4)' : 'none',
            transition: 'all 0.2s',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
          }}>
          {loading ? (
            <>
              <span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>⏳</span>
              Creando escenario...
            </>
          ) : (
            <>🎭 Comenzar práctica</>
          )}
        </button>

        <div style={{ textAlign: 'center', marginTop: 12, fontSize: 11, color: T.muted }}>
          La IA crea un personaje americano y comienza en inglés
        </div>
      </div>

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
