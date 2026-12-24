import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight } from 'lucide-react';
import { apiRequest } from '../services/api.js';
import { useAuth } from '../contexts/AuthContext.jsx';
import { SCENE_ARTWORK } from '../config/event.js';
import { getCharacter } from '../config/characters.js';

export default function RegisterPage() {
  const { register, eventStatus } = useAuth();
  const navigate = useNavigate();
  const [identities, setIdentities] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    apiRequest('/api/identities')
      .then((data) => {
        if (active) setIdentities(data.identities || []);
      })
      .catch(() => {
        if (active) setError('Could not load available friend identities.');
      })
      .finally(() => {
        if (active) setLoadingList(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedIdentity = identities.find((i) => i.name === form.name);
  const selectedChar = selectedIdentity ? getCharacter(selectedIdentity.characterKey) : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name) return setError('Please select your name from the dropdown.');
    if (!form.email.trim()) return setError('Please enter your email address.');
    if (form.password.length < 8) return setError('Password must be at least 8 characters long.');
    if (form.password !== form.confirmPassword) return setError('Passwords do not match.');

    setSubmitting(true);
    try {
      await register(form);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative z-20 mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:py-16">
      <div className="grid items-stretch gap-6 lg:grid-cols-12">
        {/* Form Card */}
        <div className="ce-surface rounded-2xl p-6 sm:p-10 lg:col-span-7">
          <p className="text-xs font-medium tracking-wide text-[#E8BC70]">Passenger Registration</p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-[#FFF9EE]">
            Claim Your Express Ticket
          </h1>
          <p className="mt-2 text-sm text-[#FFF9EE]/70">
            Select your predefined friend identity below. Each name and email can only be registered once.
          </p>

          {!eventStatus.registrationEnabled && (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#C62835]/50 bg-[#C62835]/15 px-4 py-3 text-sm text-[#FFF9EE]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E8BC70]" />
              <span>Registration is currently paused by the event admin.</span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#C62835]/60 bg-[#C62835]/20 px-4 py-3 text-sm text-[#FFF9EE]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FCA5A5]" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
            <div>
              <label htmlFor="register-name" className="block text-sm font-medium text-[#FFF9EE]/90">
                Select Your Name
              </label>
              <select
                id="register-name"
                value={form.name}
                disabled={loadingList || !eventStatus.registrationEnabled}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                className="ce-input mt-2"
                required
              >
                <option value="">{loadingList ? 'Loading passenger list...' : 'Choose your identity'}</option>
                {identities.map((id) => (
                  <option key={id.id} value={id.name} disabled={id.claimed}>
                    {id.name} {id.claimed ? '(Already Claimed)' : '— Available'}
                  </option>
                ))}
              </select>
            </div>

            {selectedChar && (
              <div className="rounded-xl border border-[#E8BC70]/25 bg-[#091815]/60 px-4 py-3 text-xs text-[#FFF9EE]/80">
                Assigned identity for <span className="font-semibold text-[#FFF9EE]">{selectedIdentity.name}</span>:{' '}
                <span className="font-semibold text-[#E8BC70]">{selectedChar.name}</span> · {selectedChar.carriage}
              </div>
            )}

            <div>
              <label htmlFor="register-email" className="block text-sm font-medium text-[#FFF9EE]/90">
                Email Address
              </label>
              <input
                id="register-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                className="ce-input mt-2"
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="register-password" className="block text-sm font-medium text-[#FFF9EE]/90">
                  Password
                </label>
                <input
                  id="register-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Min. 8 characters"
                  value={form.password}
                  onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                  className="ce-input mt-2"
                  required
                />
              </div>
              <div>
                <label htmlFor="register-confirm" className="block text-sm font-medium text-[#FFF9EE]/90">
                  Confirm Password
                </label>
                <input
                  id="register-confirm"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Repeat password"
                  value={form.confirmPassword}
                  onChange={(e) => setForm((prev) => ({ ...prev, confirmPassword: e.target.value }))}
                  className="ce-input mt-2"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !eventStatus.registrationEnabled}
              className="ce-btn-primary inline-flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold disabled:opacity-50"
            >
              <span>{submitting ? 'Issuing Ticket...' : 'Register'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#FFF9EE]/65">
            Already registered?{' '}
            <Link to="/login" className="font-medium text-[#E8BC70] hover:underline">
              Sign in here
            </Link>
          </p>
        </div>

        {/* Visual Companion Panel */}
        <div className="relative hidden overflow-hidden rounded-2xl border border-[#E8BC70]/20 lg:col-span-5 lg:block">
          <img
            src={SCENE_ARTWORK.mountainRedTrain}
            alt="Christmas Express gliding through snow-covered mountains"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#071311] via-[#071311]/45 to-transparent"
          />
          <div className="absolute inset-x-0 bottom-0 p-8">
            <p className="font-display text-2xl font-semibold text-[#FFF9EE]">
              One Fixed Identity Per Friend
            </p>
            <p className="mt-2 text-sm text-[#FFF9EE]/75">
              Once claimed, your friend identity and Marvel character remain permanently bound to
              your account for the entire Christmas Express journey.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
