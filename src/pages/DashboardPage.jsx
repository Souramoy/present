import { Link, useNavigate } from 'react-router-dom';
import { Gift, Mail, LogOut, Send, Shield, Sparkles, Trees, User } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { getCharacter } from '../config/characters.js';
import CountdownTimer from '../components/CountdownTimer.jsx';
import CharacterArtwork from '../components/CharacterArtwork.jsx';

export default function DashboardPage() {
  const { user, counts, eventStatus, logout, refreshEventStatus, refreshSession } = useAuth();
  const navigate = useNavigate();
  const char = getCharacter(user?.characterKey);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="relative z-20 mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
      {/* Greeting & Character-themed Hero Banner */}
      <section
        className="overflow-hidden rounded-2xl border border-[#E8BC70]/22"
        style={{
          background: `linear-gradient(125deg, ${char.surfaceTint} 0%, rgba(11, 31, 27, 0.92) 55%, rgba(9, 19, 33, 0.96) 100%)`,
        }}
      >
        <div className="grid items-stretch gap-6 p-6 sm:p-8 lg:grid-cols-12 lg:p-10">
          <div className="flex flex-col justify-between lg:col-span-8">
            <div>
              <p className="text-xs font-medium tracking-wide text-[#E8BC70]">
                {char.carriage} · {char.title}
              </p>
              <h1 className="mt-2 font-display text-3xl font-semibold text-[#FFF9EE] sm:text-4xl">
                Welcome aboard, {user?.name}
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#FFF9EE]/78">
                {char.description}
              </p>
            </div>

            <div className="mt-8 border-t border-[#E8BC70]/15 pt-6">
              <p className="mb-2 text-xs text-[#FFF9EE]/60">
                {eventStatus.revealed
                  ? 'Reveal Unlocked — Your Presents Are Ready'
                  : 'Countdown to Secret Reveal (25 December 2026, 00:00 IST)'}
              </p>
              <CountdownTimer
                revealAt={eventStatus.revealAt}
                compact
                onUnlock={() => {
                  refreshEventStatus();
                  refreshSession();
                }}
              />
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to="/send"
                className="ce-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold"
              >
                <Send className="h-4 w-4" />
                <span>Send a Wish</span>
              </Link>
              <Link
                to="/gifts"
                className="ce-btn-gold inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm"
              >
                <Gift className="h-4 w-4" />
                <span>My Presents ({counts.receivedCount})</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-2 rounded-xl border border-[#E8BC70]/25 px-4 py-3 text-sm font-medium text-[#FFF9EE]/80 hover:border-[#E8BC70] hover:text-[#FFF9EE] transition-colors"
              >
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col overflow-hidden rounded-xl border border-[#E8BC70]/25 bg-[#091321] lg:col-span-4">
            <div className="aspect-[4/3] w-full overflow-hidden lg:flex-1">
              <CharacterArtwork characterKey={user?.characterKey} className="h-full w-full" />
            </div>
            <div className="border-t border-[#E8BC70]/18 p-4">
              <p className="text-xs text-[#E8BC70]">{char.powerStat}</p>
              <p className="mt-0.5 font-display text-xl font-semibold text-[#FFF9EE]">{char.name}</p>
              <p className="mt-1 text-xs italic text-[#FFF9EE]/65">&ldquo;{char.holidayQuote}&rdquo;</p>
            </div>
          </div>
        </div>
      </section>

      {/* Live Counters Row */}
      <section className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="ce-surface rounded-xl p-5">
          <p className="text-xs text-[#FFF9EE]/65">Wishes Sent</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-[#FFF9EE]">
            {counts.sentCount}
          </p>
        </div>
        <div className="ce-surface rounded-xl p-5">
          <p className="text-xs text-[#FFF9EE]/65">Wishes Received</p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-[#E8BC70]">
            {counts.receivedCount}
          </p>
          <p className="mt-1 text-[11px] text-[#FFF9EE]/50">
            {eventStatus.revealed ? 'Ready to open' : 'Sealed until midnight'}
          </p>
        </div>
        <div className="ce-surface rounded-xl p-5">
          <p className="text-xs text-[#FFF9EE]/65">Village Stage</p>
          <p className="mt-2 font-display text-xl font-semibold text-[#FFF9EE] truncate">
            {eventStatus.village.stageName}
          </p>
          <p className="mt-1 text-[11px] text-[#FFF9EE]/50 tabular-nums">
            {eventStatus.village.totalWishes} total wishes
          </p>
        </div>
        <div className="ce-surface rounded-xl p-5">
          <p className="text-xs text-[#FFF9EE]/65">Express Status</p>
          <p className="mt-2 font-display text-xl font-semibold text-[#E8BC70]">
            {eventStatus.revealed ? 'Arrived' : 'En Route'}
          </p>
          <p className="mt-1 text-[11px] text-[#FFF9EE]/50">
            {eventStatus.blobConfigured ? 'Text & voice active' : 'Text active'}
          </p>
        </div>
      </section>

      {/* Destinations Grid */}
      <section className="mt-10">
        <h2 className="font-display text-2xl font-semibold text-[#FFF9EE]">Explore the Train</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              to: '/gifts',
              icon: Gift,
              title: 'My Presents',
              desc: eventStatus.revealed
                ? `Open your ${counts.receivedCount} revealed Christmas wishes and voice notes.`
                : `View your ${counts.receivedCount} sealed gift boxes waiting for midnight IST.`,
            },
            {
              to: '/mailbox',
              icon: Mail,
              title: 'Santa’s Mailbox',
              desc: 'Track your dispatched wishes and watch live received counts refresh every 10 seconds.',
            },
            {
              to: '/village',
              icon: Trees,
              title: 'Christmas Village',
              desc: 'See how every group wish adds glowing cottages, cedar trees, lamps, and snowmen.',
            },
            {
              to: '/marvel',
              icon: Shield,
              title: 'Marvel Identities',
              desc: 'Browse all ten collectible character cards assigned across the passenger roster.',
            },
            {
              to: '/play',
              icon: Sparkles,
              title: 'Holiday Arcade',
              desc: 'Play the Christmas & Marvel quiz, spin the challenge wheel, and shake your snow globe.',
            },
            {
              to: '/profile',
              icon: User,
              title: 'Profile & Settings',
              desc: 'Manage sound effects, reduced motion, password, and view your ticket details.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className="ce-surface flex flex-col justify-between rounded-xl p-6 transition-transform duration-150 hover:-translate-y-0.5 hover:border-[#E8BC70]/40"
              >
                <div>
                  <Icon className="h-5 w-5 text-[#E8BC70]" aria-hidden="true" />
                  <h3 className="mt-3 font-display text-lg font-semibold text-[#FFF9EE]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#FFF9EE]/68">{item.desc}</p>
                </div>
                <span className="mt-4 text-xs font-medium text-[#E8BC70]">Open &rarr;</span>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
