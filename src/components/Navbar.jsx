import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (path) => location.pathname === path;

  const publicLinks = [
    { to: '/village', label: 'Village' },
    { to: '/marvel', label: 'Identities' },
    { to: '/play', label: 'Arcade' },
    { to: '/admin', label: 'Admin' },
  ];

  const authLinks = [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/gifts', label: 'Presents' },
    { to: '/mailbox', label: 'Mailbox' },
    { to: '/village', label: 'Village' },
    { to: '/play', label: 'Arcade' },
  ];

  const links = user ? authLinks : publicLinks;

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E8BC70]/15 bg-[#091815]/85 backdrop-blur-md">
      {/* Strict 3-zone Top Bar Contract: Brand wordmark — 4-5 concise links — 1 primary action */}
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
        <Link
          to={user ? '/dashboard' : '/'}
          className="font-display text-xl font-semibold tracking-tight text-[#FFF9EE] whitespace-nowrap shrink-0 hover:text-[#E8BC70] transition-colors"
        >
          Christmas Express
        </Link>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium" aria-label="Primary navigation">
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`whitespace-nowrap shrink-0 transition-colors ${
                isActive(link.to)
                  ? 'text-[#E8BC70] underline decoration-[#E8BC70] underline-offset-8'
                  : 'text-[#FFF9EE]/78 hover:text-[#FFF9EE]'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden md:flex items-center shrink-0">
          {user ? (
            <Link
              to="/send"
              className="ce-btn-primary rounded-lg px-4 py-2 text-xs font-semibold tracking-wide whitespace-nowrap shrink-0"
            >
              Send Wish
            </Link>
          ) : (
            <Link
              to="/login"
              className="ce-btn-primary rounded-lg px-4 py-2 text-xs font-semibold tracking-wide whitespace-nowrap shrink-0"
            >
              Sign In
            </Link>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileOpen}
          className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E8BC70]/25 text-[#FFF9EE] hover:bg-[#123D30]/50"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#E8BC70]/15 bg-[#091815]/98 px-4 pb-5 pt-3 space-y-2"
        >
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              onClick={() => setMobileOpen(false)}
              className={`block rounded-lg px-3 py-2.5 text-sm font-medium ${
                isActive(link.to)
                  ? 'bg-[#123D30] text-[#E8BC70]'
                  : 'text-[#FFF9EE]/85 hover:bg-[#123D30]/50'
              }`}
            >
              {link.label}
            </Link>
          ))}
          {user && (
            <>
              <Link
                to="/marvel"
                onClick={() => setMobileOpen(false)}
                className="block rounded-lg px-3 py-2.5 text-sm font-medium text-[#FFF9EE]/85 hover:bg-[#123D30]/50"
              >
                Identities
              </Link>
              <Link
                to="/memories"
                onClick={() => setMobileOpen(false)}
                className="block rounded-lg px-3 py-2.5 text-sm font-medium text-[#FFF9EE]/85 hover:bg-[#123D30]/50"
              >
                Memory Wall
              </Link>
              <Link
                to="/profile"
                onClick={() => setMobileOpen(false)}
                className="block rounded-lg px-3 py-2.5 text-sm font-medium text-[#FFF9EE]/85 hover:bg-[#123D30]/50"
              >
                Profile
              </Link>
              <Link
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className="block rounded-lg px-3 py-2.5 text-sm font-medium text-[#FFF9EE]/85 hover:bg-[#123D30]/50"
              >
                Admin
              </Link>
            </>
          )}
          <div className="pt-2 border-t border-[#E8BC70]/15 flex items-center gap-3">
            {user ? (
              <>
                <Link
                  to="/send"
                  onClick={() => setMobileOpen(false)}
                  className="ce-btn-primary flex-1 rounded-lg px-4 py-2.5 text-center text-sm font-semibold"
                >
                  Send Wish
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-lg border border-[#E8BC70]/25 px-4 py-2.5 text-sm font-medium text-[#FFF9EE]/85"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="ce-btn-primary flex-1 rounded-lg px-4 py-2.5 text-center text-sm font-semibold"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg border border-[#E8BC70]/30 px-4 py-2.5 text-sm font-medium text-[#E8BC70]"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
