import { useState } from 'react';
import { T } from '../styles/tokens.js';

export function Ring({ pct, size = 80, stroke = 7, color = T.green, children }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, dash = Math.max(0, Math.min(pct, 100)) / 100 * c;
  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)', position: 'absolute' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={T.border} strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke}
          strokeDasharray={`${dash} ${c}`} strokeLinecap="round"
          style={{ transition: 'stroke-dasharray .8s ease', filter: `drop-shadow(0 0 5px ${color}88)` }} />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        {children || <span style={{ fontSize: size / 4, fontWeight: 800, color: T.text }}>{pct}%</span>}
      </div>
    </div>
  );
}

export function Bar({ pct, color = T.purple, h = 6 }) {
  return (
    <div style={{ height: h, background: T.border, borderRadius: h, overflow: 'hidden' }}>
      <div style={{ width: `${Math.min(pct, 100)}%`, height: '100%', background: color, borderRadius: h, transition: 'width .7s ease', boxShadow: `0 0 8px ${color}55` }} />
    </div>
  );
}

export function Card({ children, style = {}, onClick }) {
  const [hover, setHover] = useState(false);
  return (
    <div onClick={onClick} onMouseEnter={() => onClick && setHover(true)} onMouseLeave={() => setHover(false)}
      style={{ background: T.card, border: `1px solid ${hover ? T.borderLight : T.border}`, borderRadius: 20, padding: 16, marginBottom: 12, cursor: onClick ? 'pointer' : 'default', transition: 'border-color .2s, transform .15s', transform: hover && onClick ? 'translateY(-1px)' : 'none', ...style }}>
      {children}
    </div>
  );
}

export function Btn({ children, onClick, v = 'primary', style = {}, disabled = false, size = 'md' }) {
  const pad = size === 'sm' ? '9px 16px' : '14px 20px';
  const fs = size === 'sm' ? 13 : 15;
  const variants = {
    primary: { background: T.g1, color: '#fff', boxShadow: `0 4px 20px ${T.purpleGlow}` },
    green: { background: T.g2, color: '#fff' },
    ghost: { background: 'transparent', color: T.textSoft, border: `1px solid ${T.border}` },
    subtle: { background: T.card2, color: T.textSoft, border: `1px solid ${T.border}` },
    danger: { background: 'linear-gradient(135deg,#dc2626,#f43f5e)', color: '#fff' },
  };
  return (
    <button onClick={!disabled ? onClick : undefined} disabled={disabled}
      style={{ border: 'none', borderRadius: 14, padding: pad, fontSize: fs, fontWeight: 700, cursor: disabled ? 'not-allowed' : 'pointer', width: '100%', opacity: disabled ? .5 : 1, transition: 'opacity .15s, transform .1s', ...variants[v], ...style }}
      onMouseDown={e => { if (!disabled) e.currentTarget.style.transform = 'scale(0.97)'; }}
      onMouseUp={e => { e.currentTarget.style.transform = 'scale(1)'; }}>
      {children}
    </button>
  );
}

export function Pill({ children, color = T.purple, size = 'sm' }) {
  return <span style={{ background: color + '22', color, border: `1px solid ${color}44`, borderRadius: 20, padding: size === 'sm' ? '3px 10px' : '5px 14px', fontSize: size === 'sm' ? 11 : 13, fontWeight: 700, display: 'inline-block' }}>{children}</span>;
}

export function BackBtn({ onClick }) {
  return <button onClick={onClick} style={{ background: T.card2, border: `1px solid ${T.border}`, borderRadius: 12, width: 40, height: 40, color: T.textSoft, cursor: 'pointer', fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>←</button>;
}

export function TextInput({ value, onChange, placeholder, type = 'text', onKeyDown, autoFocus = false }) {
  const [focused, setFocused] = useState(false);
  return (
    <input value={value} onChange={onChange} type={type} placeholder={placeholder} onKeyDown={onKeyDown} autoFocus={autoFocus}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      style={{ width: '100%', background: focused ? 'rgba(124,58,237,0.06)' : T.card,
        border: `1.5px solid ${focused ? T.purple : T.border}`,
        borderRadius: 14, padding: '13px 16px', color: T.text, fontSize: 14,
        outline: 'none', boxSizing: 'border-box', marginBottom: 10,
        transition: 'border-color 0.2s, background 0.2s', fontFamily: 'inherit' }} />
  );
}

export function Heatmap({ data = [] }) {
  const weeks = 13, today = new Date(), cells = [];
  for (let i = weeks * 7 - 1; i >= 0; i--) {
    const d = new Date(today); d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const activity = data.find(r => r.date?.slice(0, 10) === key);
    const xp = activity?.xp_earned || 0;
    const intensity = xp === 0 ? 0 : xp < 50 ? 1 : xp < 150 ? 2 : xp < 300 ? 3 : 4;
    const colors = ['#1a2840', '#1e3a5f', '#1d4ed8', '#3b82f6', '#60a5fa'];
    cells.push({ key, color: colors[intensity], isToday: i === 0 });
  }
  return (
    <div>
      <div style={{ fontSize: 12, color: T.muted, marginBottom: 8 }}>Actividad últimos 3 meses</div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${weeks},1fr)`, gap: 3 }}>
        {cells.map(c => <div key={c.key} title={c.key} style={{ aspectRatio: '1', borderRadius: 3, background: c.color, border: c.isToday ? `1px solid ${T.blueLight}` : 'none' }} />)}
      </div>
    </div>
  );
}

export function MiniChart({ data = [], color = T.purple }) {
  if (!data.length) return <div style={{ height: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', color: T.muted, fontSize: 12 }}>Sin datos aún</div>;
  const max = Math.max(...data.map(d => d.v), 1), W = 260, H = 50;
  const pts = data.map((d, i) => `${(i / (data.length - 1)) * W},${H - (d.v / max) * H}`).join(' ');
  const area = `0,${H} ${pts} ${W},${H}`;
  return (
    <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ overflow: 'visible' }}>
      <defs><linearGradient id={`g${color}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity=".4" /><stop offset="100%" stopColor={color} stopOpacity="0" /></linearGradient></defs>
      <polygon points={area} fill={`url(#g${color})`} />
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
