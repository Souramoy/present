import { useCallback, useEffect, useState } from 'react';
import { Lock, LogOut, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../services/api.js';
import { getCharacter } from '../config/characters.js';
import { DEFAULT_REVEAL_AT_ISO } from '../config/event.js';
import { useAuth } from '../contexts/AuthContext.jsx';

export default function AdminPage() {
  const { refreshEventStatus } = useAuth();
  const [status, setStatus] = useState(null);
  const [overview, setOverview] = useState(null);
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [revealInput, setRevealInput] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);

  const loadStatus = useCallback(async () => {
    try {
      const s = await apiRequest('/api/admin/status');
      setStatus(s);
      if (s.isAuthenticated) {
        const o = await apiRequest('/api/admin/overview');
        setOverview(o);
        setRevealInput(o.eventSettings.revealAt.slice(0, 16));
      } else {
        setOverview(null);
      }
    } catch (err) {
      setError(err.message || 'Unable to load admin state.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const handleSetup = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await apiRequest('/api/admin/setup', {
        method: 'POST',
        body: { passcode, confirmPasscode },
      });
      setPasscode('');
      setConfirmPasscode('');
      setNotice('Admin passcode initialized securely.');
      await loadStatus();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await apiRequest('/api/admin/login', { method: 'POST', body: { passcode } });
      setPasscode('');
      await loadStatus();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleLogout = async () => {
    await apiRequest('/api/admin/logout', { method: 'POST' });
    setOverview(null);
    await loadStatus();
  };

  const updateSettings = async (patch, successText = 'Settings updated.') => {
    setError('');
    setNotice('');
    try {
      await apiRequest('/api/admin/settings', { method: 'PATCH', body: patch });
      setNotice(successText);
      await Promise.all([loadStatus(), refreshEventStatus()]);
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleParticipant = async (userId, currentDisabled) => {
    setError('');
    try {
      await apiRequest(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        body: { isDisabled: !currentDisabled },
      });
      await loadStatus();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) {
    return (
      <div className="relative z-20 mx-auto max-w-4xl px-4 py-16 text-center">
        <p className="font-display text-xl text-[#E8BC70]">Checking conductor credentials...</p>
      </div>
    );
  }

  return (
    <div className="relative z-20 mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-wide text-[#E8BC70]">Conductor Control Room</p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[#FFF9EE] sm:text-4xl">
            Admin Dashboard
          </h1>
        </div>
        {overview && (
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-lg border border-[#E8BC70]/30 px-4 py-2 text-xs font-medium text-[#FFF9EE]/80 hover:border-[#E8BC70]"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Lock Admin Session</span>
          </button>
        )}
      </div>

      {error && (
        <div role="alert" className="mt-5 rounded-xl border border-[#C62835]/60 bg-[#C62835]/20 px-4 py-3 text-sm text-[#FFF9EE]">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="mt-5 rounded-xl border border-[#2F9E74]/50 bg-[#123D30]/80 px-4 py-3 text-sm text-[#E8BC70]">
          {notice}
        </div>
      )}

      {/* First-run Admin Setup or Login Gate */}
      {!overview && (
        <div className="ce-surface mx-auto mt-10 max-w-md rounded-2xl p-6 sm:p-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#E8BC70]/30 bg-[#123D30]">
            {status?.isConfigured ? (
              <Lock className="h-5 w-5 text-[#E8BC70]" />
            ) : (
              <ShieldCheck className="h-5 w-5 text-[#E8BC70]" />
            )}
          </div>
          <h2 className="mt-4 font-display text-2xl font-semibold text-[#FFF9EE]">
            {status?.isConfigured ? 'Admin Sign In' : 'Initialize Admin Passcode'}
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-[#FFF9EE]/70">
            {status?.isConfigured
              ? 'Enter the server admin passcode to manage event settings, reveal timestamp, and participant access.'
              : 'No ADMIN_PASSCODE environment variable is configured yet. Create a one-time admin passcode (stored hashed on the server) to lock the Admin Dashboard.'}
          </p>

          <form onSubmit={status?.isConfigured ? handleLogin : handleSetup} className="mt-6 space-y-4">
            <div>
              <label htmlFor="admin-pass" className="block text-xs text-[#FFF9EE]/80">
                {status?.isConfigured ? 'Admin Passcode' : 'New Admin Passcode (min. 8 chars)'}
              </label>
              <input
                id="admin-pass"
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                className="ce-input mt-1.5"
                required
              />
            </div>

            {!status?.isConfigured && (
              <div>
                <label htmlFor="admin-pass-confirm" className="block text-xs text-[#FFF9EE]/80">
                  Confirm Admin Passcode
                </label>
                <input
                  id="admin-pass-confirm"
                  type="password"
                  value={confirmPasscode}
                  onChange={(e) => setConfirmPasscode(e.target.value)}
                  className="ce-input mt-1.5"
                  required
                />
              </div>
            )}

            <button type="submit" className="ce-btn-primary w-full rounded-xl py-3 text-sm font-semibold">
              {status?.isConfigured ? 'Unlock Admin Dashboard' : 'Claim Admin Access'}
            </button>
          </form>
        </div>
      )}

      {/* Authenticated Admin Overview */}
      {overview && (
        <div className="mt-8 space-y-8">
          {/* Summary Stats */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="ce-surface rounded-xl p-5">
              <p className="text-xs text-[#FFF9EE]/60">Claimed Seats</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#FFF9EE]">
                {overview.totals.registeredCount} / {overview.totals.totalSeats}
              </p>
            </div>
            <div className="ce-surface rounded-xl p-5">
              <p className="text-xs text-[#FFF9EE]/60">Total Wishes</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#E8BC70]">
                {overview.totals.totalWishes}
              </p>
            </div>
            <div className="ce-surface rounded-xl p-5">
              <p className="text-xs text-[#FFF9EE]/60">Reveal State</p>
              <p className="mt-1 font-display text-xl font-semibold text-[#FFF9EE]">
                {overview.revealed ? 'Unlocked' : 'Sealed'}
              </p>
            </div>
            <div className="ce-surface rounded-xl p-5">
              <p className="text-xs text-[#FFF9EE]/60">Database / Audio</p>
              <p className="mt-1 text-sm font-medium text-[#E8BC70]">
                {overview.storageMode === 'neon' ? 'Neon Postgres' : 'Preview Memory'}
              </p>
              <p className="text-[11px] text-[#FFF9EE]/55">
                Audio: {overview.blobConfigured ? 'Upstash Connected' : 'Token Needed'}
              </p>
            </div>
          </div>

          {/* Event Controls */}
          <section className="ce-surface rounded-2xl p-6 space-y-5">
            <h2 className="font-display text-2xl font-semibold text-[#FFF9EE]">Event Controls</h2>
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-[#E8BC70]/12 pb-3">
                  <div>
                    <p className="text-sm font-medium text-[#FFF9EE]">Registration Open</p>
                    <p className="text-xs text-[#FFF9EE]/55">Allow unclaimed identities to sign up</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateSettings({
                        registrationEnabled: !overview.eventSettings.registrationEnabled,
                      })
                    }
                    className={`rounded-lg border px-4 py-1.5 text-xs font-semibold ${
                      overview.eventSettings.registrationEnabled
                        ? 'border-[#2F9E74] bg-[#123D30] text-[#E8BC70]'
                        : 'border-[#C62835]/60 bg-[#C62835]/20 text-[#FCA5A5]'
                    }`}
                  >
                    {overview.eventSettings.registrationEnabled ? 'Enabled' : 'Disabled'}
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-[#FFF9EE]">Wish Sending Active</p>
                    <p className="text-xs text-[#FFF9EE]/55">Pause or resume boarding new wishes</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateSettings({
                        eventEnabled: !overview.eventSettings.eventEnabled,
                      })
                    }
                    className={`rounded-lg border px-4 py-1.5 text-xs font-semibold ${
                      overview.eventSettings.eventEnabled
                        ? 'border-[#2F9E74] bg-[#123D30] text-[#E8BC70]'
                        : 'border-[#C62835]/60 bg-[#C62835]/20 text-[#FCA5A5]'
                    }`}
                  >
                    {overview.eventSettings.eventEnabled ? 'Active' : 'Paused'}
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <label htmlFor="admin-reveal" className="block text-xs text-[#FFF9EE]/75">
                  Reveal Timestamp (UTC ISO)
                </label>
                <div className="flex flex-wrap gap-2">
                  <input
                    id="admin-reveal"
                    type="datetime-local"
                    value={revealInput}
                    onChange={(e) => setRevealInput(e.target.value)}
                    className="ce-input flex-1 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateSettings({ revealAt: new Date(`${revealInput}:00.000Z`).toISOString() }, 'Reveal timestamp saved.')
                    }
                    className="ce-btn-gold rounded-lg px-4 py-2 text-xs whitespace-nowrap"
                  >
                    Save Time
                  </button>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      updateSettings({ revealAt: new Date(Date.now() - 1000).toISOString() }, 'Reveal unlocked!')
                    }
                    className="rounded-lg border border-[#E8BC70]/35 px-3 py-1.5 text-xs text-[#E8BC70] hover:bg-[#E8BC70]/15"
                  >
                    Unlock Reveal Now
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateSettings({ revealAt: DEFAULT_REVEAL_AT_ISO }, 'Reset to 25 Dec 2026, 00:00 IST.')
                    }
                    className="rounded-lg border border-[#E8BC70]/20 px-3 py-1.5 text-xs text-[#FFF9EE]/75 hover:border-[#E8BC70]/50"
                  >
                    Reset to 25 Dec 2026 00:00 IST
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Participants Table */}
          <section className="ce-surface overflow-hidden rounded-2xl">
            <div className="border-b border-[#E8BC70]/15 p-6">
              <h2 className="font-display text-2xl font-semibold text-[#FFF9EE]">
                Passenger Roster
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E8BC70]/15 text-xs text-[#E8BC70]">
                  <tr>
                    <th className="px-6 py-3 font-medium">Friend</th>
                    <th className="px-6 py-3 font-medium">Character</th>
                    <th className="px-6 py-3 font-medium">Email</th>
                    <th className="px-6 py-3 font-medium text-right">Sent</th>
                    <th className="px-6 py-3 font-medium text-right">Received</th>
                    <th className="px-6 py-3 font-medium">Status</th>
                    <th className="px-6 py-3 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8BC70]/10">
                  {overview.participants.map((p) => (
                    <tr key={p.identityId} className="hover:bg-[#123D30]/35">
                      <td className="px-6 py-3 font-medium text-[#FFF9EE] whitespace-nowrap">{p.name}</td>
                      <td className="px-6 py-3 text-[#FFF9EE]/75 whitespace-nowrap">
                        {getCharacter(p.characterKey).name}
                      </td>
                      <td className="px-6 py-3 text-[#FFF9EE]/65">{p.email || '—'}</td>
                      <td className="px-6 py-3 text-right font-mono tabular-nums text-[#FFF9EE]/85">
                        {p.sentCount}
                      </td>
                      <td className="px-6 py-3 text-right font-mono tabular-nums text-[#E8BC70]">
                        {p.receivedCount}
                      </td>
                      <td className="px-6 py-3 text-xs whitespace-nowrap">
                        {!p.claimed ? (
                          <span className="text-[#FFF9EE]/45">Unclaimed</span>
                        ) : p.isDisabled ? (
                          <span className="text-[#FCA5A5]">Paused</span>
                        ) : (
                          <span className="text-[#6EE7B7]">Active</span>
                        )}
                      </td>
                      <td className="px-6 py-3 text-right whitespace-nowrap">
                        {p.userId && (
                          <button
                            type="button"
                            onClick={() => toggleParticipant(p.userId, p.isDisabled)}
                            className="text-xs font-medium text-[#E8BC70] hover:underline"
                          >
                            {p.isDisabled ? 'Restore' : 'Pause'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
