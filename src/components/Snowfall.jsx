import { useMemo } from 'react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';

export default function Snowfall({ count = 32 }) {
  const { reduceMotion } = usePreferences();

  const flakes = useMemo(() => {
    return Array.from({ length: count }, (_, idx) => {
      const seed = (idx * 73 + 19) % 100;
      const left = ((idx * 37.3 + 7) % 100).toFixed(2);
      const size = (2 + (seed % 4) * 1.1).toFixed(1);
      const duration = (10 + (seed % 11) * 1.25).toFixed(1);
      const delay = (-((idx * 1.7) % 14)).toFixed(1);
      const drift = `${(seed % 2 === 0 ? 1 : -1) * (16 + (seed % 34))}px`;
      return { id: idx, left, size, duration, delay, drift };
    });
  }, [count]);

  if (reduceMotion) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10 overflow-hidden"
    >
      {flakes.map((flake) => (
        <span
          key={flake.id}
          className="animate-snowfall absolute top-0 rounded-full bg-[#FFF9EE]/80"
          style={{
            left: `${flake.left}%`,
            width: `${flake.size}px`,
            height: `${flake.size}px`,
            '--snow-duration': `${flake.duration}s`,
            '--snow-delay': `${flake.delay}s`,
            '--snow-drift': flake.drift,
          }}
        />
      ))}
    </div>
  );
}
