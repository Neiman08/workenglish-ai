// ================================================================
// TeacherAvatar — shared premium avatar for AI characters.
// Renders a real photo when `photo` is set on the character (see
// CHARACTERS in lib/voice.js); falls back to the emoji avatar until
// real headshots are uploaded. `speaking` adds a pulsing ring/glow.
// ================================================================
import { T } from '../styles/tokens.js';

export default function TeacherAvatar({ photo, emoji, size = 40, speaking = false, color = T.purple }) {
  const ring = speaking ? {
    boxShadow: `0 0 0 3px ${color}55, 0 0 18px ${color}88`,
    animation: 'teacherAvatarPulse 1.1s ease-in-out infinite',
  } : {
    boxShadow: `0 0 0 1px rgba(255,255,255,.08)`,
  };

  return (
    <div style={{
      width: size, height: size, borderRadius: '50%', flexShrink: 0,
      position: 'relative', overflow: 'hidden',
      background: photo ? `center/cover no-repeat url(${photo})` : 'linear-gradient(135deg,rgba(124,58,237,0.22),rgba(59,130,246,0.14))',
      border: `1px solid ${T.border}`,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: size * 0.5,
      transition: 'box-shadow 0.25s ease',
      ...ring,
    }}>
      {!photo && emoji}
    </div>
  );
}
