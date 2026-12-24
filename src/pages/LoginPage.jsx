import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight } from 'lucide-react';
import { apiRequest } from '../services/api.js';
import { useAuth } from '../contexts/AuthContext.jsx';
import { SCENE_ARTWORK } from '../config/event.js';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [identities, setIdentities] = useState([]);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    apiRequest('/api/identities')
      .then((data) => {
        if (active) setIdentities(data.identities || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name || !form.email.trim() || !form.password) {
      return setError('Please select your name and enter both email and password.');
    }
    setSubmitting(true);
    try {
      await login(form);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative z-20 mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:py-16">
      <div className="grid items-stretch gap-6 lg:grid-cols-12">
        <div className="relative hidden overflow-hidden rounded-2xl border border-[#E8BC70]/20 lg:col-span-5 lg:block">
          <img
            src={SCENE_ARTWORK.heroVillageTrain}
            alt="Christmas Express illuminated village"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#071311] via-[#071311]/45 to-transparent"
          />
          <div className="absolute inset-x-0 bottom-0 p-8">
            <p className="font-display text-2xl font-semibold text-[#FFF9EE]">
              Welcome Back Aboard
            </p>
            <p className="mt-2 text-sm text-[#FFF9EE]/75">
              All three fields — your name, registered email, and password — must match your account
              to unlock your private carriage.
            </p>
          </div>
        </div>

        <div className="ce-surface rounded-2xl p-6 sm:p-10 lg:col-span-7">
          <p className="text-xs font-medium tracking-wide text-[#E8BC70]">Passenger Sign In</p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-[#FFF9EE]">
            Board Your Carriage
          </h1>
          <p className="mt-2 text-sm text-[#FFF9EE]/70">
            Enter your predefined identity, email address, and password to check your mailbox and
            send wishes.
          </p>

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
              <label htmlFor="login-name" className="block text-sm font-medium text-[#FFF9EE]/90">
                Your Name
              </label>
              <select
                id="login-name"
                value={form.name}
                onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                className="ce-input mt-2"
                required
              >
                <option value="">Select your name</option>
                {identities.map((id) => (
                  <option key={id.id} value={id.name}>
                    {id.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-[#FFF9EE]/90">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                className="ce-input mt-2"
                required
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-medium text-[#FFF9EE]/90">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                value={form.password}
                onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                className="ce-input mt-2"
                required
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="ce-btn-primary inline-flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold disabled:opacity-50"
            >
              <span>{submitting ? 'Checking Ticket...' : 'Login'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#FFF9EE]/65">
            First time riding the Express?{' '}
            <Link to="/register" className="font-medium text-[#E8BC70] hover:underline">
              Claim your identity
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
