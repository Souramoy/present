import { useEffect, useState } from 'react';
import { computeCountdownParts } from '../../lib/rules.js';
import { useAuth } from '../contexts/AuthContext.jsx';

export default function CountdownTimer({ revealAt, compact = false, onUnlock }) {
  const { getServerNowMs } = useAuth();
  const [parts, setParts] = useState(() => computeCountdownParts(revealAt, getServerNowMs()));

  useEffect(() => {
    const tick = () => {
      const next = computeCountdownParts(revealAt, getServerNowMs());
      setParts(next);
      if (next.unlocked && onUnlock) onUnlock();
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [revealAt, getServerNowMs, onUnlock]);

  const pad = (n) => String(n).padStart(2, '0');

  if (parts.unlocked) {
    return (
      <div className="inline-flex items-center gap-3 text-[#E8BC70]">
        <span className="font-display text-xl sm:text-2xl font-semibold tracking-wide">
          The Christmas Express Has Arrived — Gifts Unlocked
        </span>
      </div>
    );
  }

  const units = [
    { label: 'Days', value: pad(parts.days) },
    { label: 'Hours', value: pad(parts.hours) },
    { label: 'Minutes', value: pad(parts.minutes) },
    { label: 'Seconds', value: pad(parts.seconds) },
  ];

  return (
    <div
      className={`flex items-center ${compact ? 'gap-2.5 sm:gap-3' : 'gap-3 sm:gap-5'}`}
      aria-label={`Countdown to reveal: ${parts.days} days, ${parts.hours} hours, ${parts.minutes} minutes, ${parts.seconds} seconds`}
    >
      {units.map((unit, idx) => (
        <div key={unit.label} className="flex items-center gap-2.5 sm:gap-4">
          <div className="flex flex-col items-center">
            <span
              className={`font-mono tabular-nums font-semibold text-[#FFF9EE] ${
                compact ? 'text-xl sm:text-2xl' : 'text-3xl sm:text-5xl'
              }`}
            >
              {unit.value}
            </span>
            <span className="mt-0.5 text-[11px] sm:text-xs text-[#E8BC70]/85 tracking-wide">
              {unit.label}
            </span>
          </div>
          {idx < units.length - 1 && (
            <span
              aria-hidden="true"
              className={`text-[#E8BC70]/55 font-mono ${compact ? 'text-lg -mt-4' : 'text-2xl sm:text-4xl -mt-5'}`}
            >
              :
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
