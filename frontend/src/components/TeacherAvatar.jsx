// ================================================================
// TeacherAvatar — shared premium avatar for AI characters.
// Renders a real photo when `photo` is set on the character (see
// CHARACTERS in lib/voice.js); falls back to the emoji avatar until
// real headshots are uploaded.
//
// `speaking` shows a glow ring. Pass `levelRef` (a ref whose .current
// holds 0..1, updated imperatively by the TTS analyser in voice.js) to
// drive that ring from real playback amplitude at 60fps — this reads
// the ref via its own requestAnimationFrame loop and writes directly
// to the DOM, so the rest of the screen never re-renders per audio
// frame. Idle avatars get a subtle CSS "breathing" animation instead.
// ================================================================
import { useEffect, useRef, memo } from 'react';
import { T } from '../styles/tokens.js';

function TeacherAvatar({ photo, emoji, size = 40, speaking = false, levelRef = null, color = T.purple, online = false }) {
  const ringElRef = useRef(null);

  useEffect(() => {
    if (!speaking || !levelRef || !ringElRef.current) return;
    let raf;
    const tick = () => {
      const level = levelRef.current || 0;
      const el = ringElRef.current;
      if (el) {
        const alphaHex = Math.round(90 + level * 110).toString(16).padStart(2, '0');
        el.style.boxShadow = `0 0 0 ${3 + level * 2}px ${color}${alphaHex}, 0 0 ${18 + level * 26}px ${color}88`;
        el.style.transform = `scale(${1 + level * 0.05})`;
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [speaking, levelRef, color]);

  const baseRingStyle = speaking ? {
    boxShadow: `0 0 0 3px ${color}55, 0 0 18px ${color}88`,
    animation: levelRef ? 'none' : 'teacherAvatarPulse 1.1s ease-in-out infinite',
  } : {
    boxShadow: `0 0 0 1px rgba(255,255,255,.08)`,
    animation: 'teacherAvatarBreathe 3.2s ease-in-out infinite',
  };

  return (
    <div style={{ position: 'relative', flexShrink: 0, width: size, height: size }}>
      <div ref={ringElRef} style={{
        width: size, height: size, borderRadius: '50%',
        position: 'relative', overflow: 'hidden',
        background: photo ? `center/cover no-repeat url(${photo})` : 'linear-gradient(135deg,rgba(124,58,237,0.22),rgba(59,130,246,0.14))',
        border: `1px solid ${T.border}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: size * 0.5,
        transition: 'box-shadow 0.25s ease',
        ...baseRingStyle,
      }}>
        {!photo && emoji}
      </div>
      {online && (
        <div className="online-dot" style={{
          position: 'absolute', bottom: 1, right: 1,
          width: Math.max(9, size * 0.22), height: Math.max(9, size * 0.22),
          border: '2px solid var(--bg)',
        }} />
      )}
    </div>
  );
}

export default memo(TeacherAvatar);
