import { useEffect, useRef, useState } from 'react';

// Live microphone input level (0..1), sampled independently from any
// speech-recognition engine already listening — used purely to drive
// a real waveform/pulse instead of a canned CSS animation.
// Fails silently (level stays 0) if getUserMedia/AudioContext is unavailable.
export default function useMicLevel(active) {
  const [level, setLevel] = useState(0);
  const rafRef = useRef(null);
  const cleanupRef = useRef(null);

  useEffect(() => {
    if (!active) { setLevel(0); return; }
    let cancelled = false;

    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (cancelled) { stream.getTracks().forEach(t => t.stop()); return; }

        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        const ctx = new AudioCtx();
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);

        const tick = () => {
          analyser.getByteFrequencyData(data);
          const avg = data.reduce((s, v) => s + v, 0) / data.length;
          setLevel(Math.min(1, avg / 90));
          rafRef.current = requestAnimationFrame(tick);
        };
        tick();

        cleanupRef.current = () => {
          cancelAnimationFrame(rafRef.current);
          source.disconnect();
          analyser.disconnect();
          ctx.close().catch(() => {});
          stream.getTracks().forEach(t => t.stop());
        };
      } catch {
        // No mic permission / unsupported — the caller's CSS fallback animation still runs.
      }
    })();

    return () => {
      cancelled = true;
      cleanupRef.current?.();
      cleanupRef.current = null;
      setLevel(0);
    };
  }, [active]);

  return level;
}
