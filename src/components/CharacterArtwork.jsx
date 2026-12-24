import { useState } from 'react';
import { getCharacter } from '../config/characters.js';

function EmblemSVG({ emblem, primary, secondary }) {
  const stroke = secondary || '#E8BC70';
  const fill = primary || '#123D30';

  switch (emblem) {
    case 'strength':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
          <defs>
            <radialGradient id="hulk-glow" cx="50%" cy="45%" r="55%">
              <stop offset="0%" stopColor="#22C55E" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#091815" stopOpacity="0.1" />
            </radialGradient>
          </defs>
          <circle cx="60" cy="60" r="52" fill="url(#hulk-glow)" stroke={stroke} strokeWidth="2" />
          <polygon points="60,20 92,40 92,80 60,100 28,80 28,40" fill={fill} fillOpacity="0.85" stroke="#4ADE80" strokeWidth="2.5" />
          <path d="M44 68 L44 48 C44 44 50 44 50 48 L50 56 M50 46 C50 41 58 41 58 46 L58 56 M58 46 C58 41 66 41 66 46 L66 56 M66 48 C66 44 74 44 74 48 L74 68 C74 79 65 84 59 84 C52 84 44 79 44 68Z" fill="none" stroke={stroke} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'sanctum':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
          <circle cx="60" cy="60" r="52" fill="rgba(180,83,9,0.2)" stroke="#F59E0B" strokeWidth="2" />
          <circle cx="60" cy="60" r="40" fill="none" stroke="#FBBF24" strokeWidth="1.5" strokeDasharray="6 4" />
          <rect x="36" y="36" width="48" height="48" fill="none" stroke="#FDE68A" strokeWidth="2" transform="rotate(45 60 60)" />
          <rect x="36" y="36" width="48" height="48" fill="none" stroke="#F59E0B" strokeWidth="2" />
          <circle cx="60" cy="60" r="10" fill="#10B981" stroke="#FDE68A" strokeWidth="2.5" />
        </svg>
      );
    case 'panther':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
          <circle cx="60" cy="60" r="52" fill="rgba(124,58,237,0.22)" stroke="#A78BFA" strokeWidth="2" />
          <path d="M60 22 L90 42 L82 84 L60 98 L38 84 L30 42 Z" fill="#1E1B4B" stroke={stroke} strokeWidth="2" />
          <path d="M40 34 L48 48 L36 46 Z M80 34 L72 48 L84 46 Z" fill="#C4B5FD" />
          <path d="M42 60 Q51 54 56 62 M78 60 Q69 54 64 62" fill="none" stroke="#E8BC70" strokeWidth="3" strokeLinecap="round" />
          <path d="M45 78 L54 70 L60 76 L66 70 L75 78" fill="none" stroke="#C4B5FD" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'horns':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
          <circle cx="60" cy="60" r="52" fill="rgba(5,150,105,0.2)" stroke="#E8BC70" strokeWidth="2" />
          <path d="M46 78 C24 68 20 34 32 18 C36 38 42 50 54 58" fill="none" stroke="#E8BC70" strokeWidth="5" strokeLinecap="round" />
          <path d="M74 78 C96 68 100 34 88 18 C84 38 78 50 66 58" fill="none" stroke="#E8BC70" strokeWidth="5" strokeLinecap="round" />
          <path d="M46 66 L60 54 L74 66 L68 92 L52 92 Z" fill="#065F46" stroke="#E8BC70" strokeWidth="2.5" />
          <circle cx="60" cy="70" r="5" fill="#FDE68A" />
        </svg>
      );
    case 'chaos':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
          <circle cx="60" cy="60" r="52" fill="rgba(220,38,38,0.24)" stroke="#FB7185" strokeWidth="2" />
          <path d="M30 50 L44 30 L60 58 L76 30 L90 50 L82 62 L60 44 L38 62 Z" fill="#C62835" stroke="#FDE68A" strokeWidth="2" />
          <circle cx="60" cy="74" r="18" fill="none" stroke="#FB7185" strokeWidth="2.5" strokeDasharray="5 3" />
          <circle cx="60" cy="74" r="8" fill="#F43F5E" />
        </svg>
      );
    case 'cassette':
    default:
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
          <circle cx="60" cy="60" r="52" fill="rgba(217,119,6,0.2)" stroke="#FBBF24" strokeWidth="2" />
          <rect x="26" y="38" width="68" height="44" rx="6" fill="#3B1D5E" stroke="#FBBF24" strokeWidth="2.5" />
          <rect x="33" y="45" width="54" height="18" rx="2" fill="#D97706" fillOpacity="0.85" />
          <circle cx="46" cy="54" r="5" fill="#091815" stroke="#FFF9EE" strokeWidth="1.5" />
          <circle cx="74" cy="54" r="5" fill="#091815" stroke="#FFF9EE" strokeWidth="1.5" />
          <polygon points="40,82 80,82 74,72 46,72" fill="#1F2937" stroke="#FBBF24" strokeWidth="1.5" />
        </svg>
      );
  }
}

export default function CharacterArtwork({ characterKey, className = 'w-full h-full', compact = false }) {
  const char = getCharacter(characterKey);
  const [imgFailed, setImgFailed] = useState(false);

  if (char.image && !imgFailed) {
    return (
      <img
        src={char.image}
        alt={`${char.name} holiday identity artwork`}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setImgFailed(true)}
        className={`object-cover object-top ${className}`}
      />
    );
  }

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden ${className}`}
      style={{
        background: `radial-gradient(circle at 50% 35%, ${char.primaryColor}66 0%, #0D1F1C 72%, #091321 100%)`,
      }}
    >
      <div className={compact ? 'w-11 h-11 p-1' : 'w-36 h-36 sm:w-40 sm:h-40 p-2'}>
        <EmblemSVG
          emblem={char.emblem}
          primary={char.primaryColor}
          secondary={char.secondaryColor}
        />
      </div>
    </div>
  );
}
