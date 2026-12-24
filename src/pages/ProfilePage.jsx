import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Volume2, VolumeX } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { getCharacter } from '../config/characters.js';
import { apiRequest } from '../services/api.js';
import { playChime } from '../utils/sound.js';
import CharacterArtwork from '../components/CharacterArtwork.jsx';

export default function ProfilePage() {
  const { user, counts, logout } = useAuth();
  const { soundEnabled, volume, reduceMotion, updatePrefs } = usePreferences();
  const navigate = useNavigate();
  const char = getCharacter(user?.characterKey);

  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwStatus, setPwStatus] = useState({ type: '', text: '' });
  const [savingPw, setSavingPw] = useState(false);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwStatus({ type: '', text: '' });
    if (pwForm.newPassword.length < 8) {
      return setPwStatus({ type: 'error', text: 'New password must be at least 8 characters.' });
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      return setPwStatus({ type: 'error', text: 'New passwords do not match.' });
    }
    setSavingPw(true);
    try {
      const res = await apiRequest('/api/auth/change-password', { method: 'POST', body: pwForm });
      setPwStatus({ type: 'success', text: res.message || 'Password updated.' });
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setPwStatus({ type: 'error', text: err.message || 'Could not update password.' });
    } finally {
      setSavingPw(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="relative z-20 mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:py-12">
      <h1 className="font-display text-3xl font-semibold text-[#FFF9EE] sm:text-4xl">
        Passenger Profile
      </h1>
      <p className="mt-1 text-sm text-[#FFF9EE]/68">
        Your predefined friend identity and Marvel character are permanently locked for the event.
      </p>

      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <div className="ce-surface overflow-hidden rounded-2xl lg:col-span-5">
          <div className="aspect-[4/3] w-full bg-[#091321]">
            <CharacterArtwork characterKey={user?.characterKey} className="h-full w-full" />
          </div>
          <div className="p-6 space-y-3 text-sm">
            <div>
              <p className="text-xs text-[#FFF9EE]/55">Registered Name (Locked)</p>
              <p className="font-display text-xl font-semibold text-[#FFF9EE]">{user?.name}</p>
            </div>
            <div>
              <p className="text-xs text-[#FFF9EE]/55">Email Address</p>
              <p className="text-[#FFF9EE]/88 break-all">{user?.email}</p>
            </div>
            <div>
              <p className="text-xs text-[#FFF9EE]/55">Marvel Identity</p>
              <p className="text-[#E8BC70] font-medium">
                {char.name} · {char.carriage}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 border-t border-[#E8BC70]/15 pt-4">
              <div>
                <p className="font-mono text-xl font-semibold tabular-nums text-[#FFF9EE]">
                  {counts.sentCount}
                </p>
                <p className="text-xs text-[#FFF9EE]/55">Wishes Sent</p>
              </div>
              <div>
                <p className="font-mono text-xl font-semibold tabular-nums text-[#E8BC70]">
                  {counts.receivedCount}
                </p>
                <p className="text-xs text-[#FFF9EE]/55">Wishes Received</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#C62835]/50 px-4 py-2.5 text-xs font-semibold text-[#FCA5A5] hover:bg-[#C62835]/20"
            >
              <LogOut className="h-4 w-4" />
              <span>Logout</span>
            </button>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-7">
          {/* Preferences */}
          <section className="ce-surface rounded-2xl p-6 space-y-5">
            <h2 className="font-display text-xl font-semibold text-[#FFF9EE]">
              Experience Preferences
            </h2>
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-[#FFF9EE]">Festive Sound Effects</p>
                <p className="text-xs text-[#FFF9EE]/60">Played only when you interact (never autoplays)</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const next = !soundEnabled;
                  updatePrefs({ soundEnabled: next });
                  if (next) playChime(volume);
                }}
                className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold ${
                  soundEnabled
                    ? 'border-[#E8BC70] bg-[#E8BC70]/20 text-[#E8BC70]'
                    : 'border-[#E8BC70]/25 text-[#FFF9EE]/70'
                }`}
              >
                {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                <span>{soundEnabled ? 'Enabled' : 'Muted'}</span>
              </button>
            </div>

            <div>
              <div className="flex justify-between text-xs text-[#FFF9EE]/75 mb-1.5">
                <label htmlFor="pref-volume">Sound Volume</label>
                <span className="font-mono tabular-nums">{Math.round(volume * 100)}%</span>
              </div>
              <input
                id="pref-volume"
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={volume}
                onChange={(e) => updatePrefs({ volume: Number(e.target.value) })}
                className="w-full accent-[#E8BC70]"
              />
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-[#E8BC70]/15 pt-4">
              <div>
                <p className="text-sm font-medium text-[#FFF9EE]">Reduced Motion</p>
                <p className="text-xs text-[#FFF9EE]/60">Pause snowfall and twinkling light animations</p>
              </div>
              <button
                type="button"
                onClick={() => updatePrefs({ reduceMotion: !reduceMotion })}
                className={`rounded-lg border px-4 py-2 text-xs font-semibold ${
                  reduceMotion
                    ? 'border-[#E8BC70] bg-[#E8BC70]/20 text-[#E8BC70]'
                    : 'border-[#E8BC70]/25 text-[#FFF9EE]/70'
                }`}
              >
                {reduceMotion ? 'On' : 'Off'}
              </button>
            </div>
          </section>

          {/* Change Password */}
          <section className="ce-surface rounded-2xl p-6">
            <h2 className="font-display text-xl font-semibold text-[#FFF9EE]">Change Password</h2>
            {pwStatus.text && (
              <p
                role="alert"
                className={`mt-4 rounded-lg px-4 py-2.5 text-xs ${
                  pwStatus.type === 'error'
                    ? 'border border-[#C62835]/60 bg-[#C62835]/20 text-[#FFF9EE]'
                    : 'border border-[#2F9E74]/50 bg-[#123D30]/80 text-[#E8BC70]'
                }`}
              >
                {pwStatus.text}
              </p>
            )}
            <form onSubmit={handlePasswordChange} className="mt-4 space-y-4">
              <div>
                <label htmlFor="pw-current" className="block text-xs text-[#FFF9EE]/75">
                  Current Password
                </label>
                <input
                  id="pw-current"
                  type="password"
                  value={pwForm.currentPassword}
                  onChange={(e) => setPwForm((p) => ({ ...p, currentPassword: e.target.value }))}
                  className="ce-input mt-1.5"
                  required
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="pw-new" className="block text-xs text-[#FFF9EE]/75">
                    New Password
                  </label>
                  <input
                    id="pw-new"
                    type="password"
                    value={pwForm.newPassword}
                    onChange={(e) => setPwForm((p) => ({ ...p, newPassword: e.target.value }))}
                    className="ce-input mt-1.5"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="pw-confirm" className="block text-xs text-[#FFF9EE]/75">
                    Confirm New Password
                  </label>
                  <input
                    id="pw-confirm"
                    type="password"
                    value={pwForm.confirmPassword}
                    onChange={(e) => setPwForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                    className="ce-input mt-1.5"
                    required
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={savingPw}
                className="ce-btn-gold rounded-xl px-5 py-2.5 text-xs disabled:opacity-50"
              >
                {savingPw ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
