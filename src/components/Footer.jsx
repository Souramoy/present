import { Link } from 'react-router-dom';
import { Volume2, VolumeX } from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { playChime } from '../utils/sound.js';

export default function Footer() {
  const { soundEnabled, volume, updatePrefs } = usePreferences();

  const toggleSound = () => {
    const next = !soundEnabled;
    updatePrefs({ soundEnabled: next });
    if (next) playChime(volume);
  };

  return (
    <footer className="relative z-20 mt-16 border-t border-[#E8BC70]/15 bg-[#071311]/80">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="font-display text-lg font-semibold text-[#FFF9EE]">Christmas Express</p>
          <p className="mt-1 text-xs text-[#FFF9EE]/60">
            Private holiday exchange for 10 friends · Reveal 25 December 2026, 00:00 IST
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#FFF9EE]/70">
          <Link to="/marvel" className="hover:text-[#E8BC70] transition-colors">
            Identities
          </Link>
          <Link to="/village" className="hover:text-[#E8BC70] transition-colors">
            Village
          </Link>
          <Link to="/memories" className="hover:text-[#E8BC70] transition-colors">
            Memory Wall
          </Link>
          <Link to="/profile" className="hover:text-[#E8BC70] transition-colors">
            Profile
          </Link>
          <Link to="/admin" className="hover:text-[#E8BC70] transition-colors">
            Admin
          </Link>
          <button
            type="button"
            onClick={toggleSound}
            className="inline-flex items-center gap-1.5 text-[#E8BC70] hover:text-[#FFF9EE] transition-colors"
            aria-label={soundEnabled ? 'Mute festive sound effects' : 'Enable festive sound effects'}
          >
            {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            <span>{soundEnabled ? 'Sound On' : 'Sound Off'}</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
