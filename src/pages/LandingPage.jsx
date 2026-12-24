import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Gift, Lock, Mic, Shield } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { SCENE_ARTWORK } from '../config/event.js';
import { CHARACTER_LIST } from '../config/characters.js';
import CountdownTimer from '../components/CountdownTimer.jsx';
import CharacterArtwork from '../components/CharacterArtwork.jsx';

const LIGHT_COLORS = ['#E8BC70', '#C62835', '#FFF9EE', '#2F9E74', '#E8BC70', '#C62835', '#FFF9EE', '#2F9E74'];

export default function LandingPage() {
  const { user, eventStatus } = useAuth();
  const featuredHeroes = CHARACTER_LIST.slice(0, 4);

  return (
    <div className="relative z-20">
      {/* Subtle festive string lights */}
      <div
        aria-hidden="true"
        className="mx-auto flex max-w-6xl items-center justify-around px-6 py-2 opacity-90"
      >
        {Array.from({ length: 16 }).map((_, idx) => (
          <span
            key={idx}
            className="animate-twinkle h-2 w-2 rounded-full"
            style={{
              backgroundColor: LIGHT_COLORS[idx % LIGHT_COLORS.length],
              boxShadow: `0 0 10px ${LIGHT_COLORS[idx % LIGHT_COLORS.length]}`,
              '--twinkle-duration': `${2.2 + (idx % 4) * 0.6}s`,
              '--twinkle-delay': `${(idx % 5) * 0.4}s`,
            }}
          />
        ))}
      </div>

      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-4 sm:px-6 lg:pb-24">
        <div className="relative overflow-hidden rounded-2xl border border-[#E8BC70]/25 bg-[#091815]">
          <img
            src={SCENE_ARTWORK.heroVillageTrain}
            alt="Santa riding the illuminated Christmas Express train through a snowy village"
            referrerPolicy="no-referrer"
            className="h-[560px] w-full object-cover object-center sm:h-[580px] lg:h-[620px]"
          />
          {/* Measured gradient scrim for WCAG contrast */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#071311] via-[#091815]/68 to-[#091815]/28"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#071311]/92 via-[#091815]/48 to-transparent"
          />

          <div className="absolute inset-0 flex flex-col justify-end p-5 sm:p-10 lg:p-14">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-2xl"
            >
              <p className="text-xs sm:text-sm font-medium tracking-wide text-[#E8BC70]">
                Ten Friends · One Private Journey · <span className="whitespace-nowrap">25 Dec 2026</span>
              </p>
              <h1
                className="mt-3 font-display text-4xl font-semibold leading-[1.1] tracking-tight text-[#FFF9EE] sm:text-5xl lg:text-6xl"
                style={{ textWrap: 'balance' }}
              >
                Welcome aboard the Christmas Express
              </h1>
              <p className="mt-4 max-w-xl font-display italic text-lg text-[#FFF9EE]/90 sm:text-xl">
                A journey of wishes, surprises and friendship.
              </p>

              <div className="mt-7">
                <CountdownTimer revealAt={eventStatus.revealAt} />
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to={user ? '/dashboard' : '/register'}
                  className="ce-btn-primary inline-flex items-center gap-2.5 rounded-xl px-7 py-3.5 text-sm font-semibold tracking-wide"
                >
                  <span>{user ? 'Open Your Dashboard' : 'Board the Christmas Express'}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                {!user && (
                  <Link
                    to="/login"
                    className="inline-flex items-center rounded-xl border border-[#FFF9EE]/30 bg-[#091815]/55 px-6 py-3.5 text-sm font-medium text-[#FFF9EE] backdrop-blur-sm hover:border-[#E8BC70] hover:text-[#E8BC70] transition-colors"
                  >
                    Already Have a Ticket? Sign In
                  </Link>
                )}
              </div>
            </motion.div>
          </div>
        </div>

        {/* Quiet full-width facts strip below hero */}
        <div className="mt-6 grid grid-cols-2 gap-4 border-y border-[#E8BC70]/15 py-5 sm:grid-cols-4">
          <div>
            <p className="font-mono text-2xl font-semibold tabular-nums text-[#FFF9EE]">
              {eventStatus.counts.registeredCount} / {eventStatus.counts.totalSeats}
            </p>
            <p className="mt-1 text-xs text-[#FFF9EE]/65">Seats Claimed</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-semibold tabular-nums text-[#FFF9EE]">
              {eventStatus.counts.totalWishes}
            </p>
            <p className="mt-1 text-xs text-[#FFF9EE]/65">Wishes Boarded</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-semibold tabular-nums text-[#E8BC70]">
              {eventStatus.revealed ? 'Unlocked' : 'Sealed'}
            </p>
            <p className="mt-1 text-xs text-[#FFF9EE]/65">Gift Vault Status</p>
          </div>
          <div>
            <p className="font-display text-xl font-semibold text-[#FFF9EE] truncate">
              {eventStatus.village.stageName}
            </p>
            <p className="mt-1 text-xs text-[#FFF9EE]/65">Village Progress</p>
          </div>
        </div>
      </section>

      {/* How It Works — Editorial numbered flow */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-wide text-[#E8BC70]">The Voyage</p>
          <h2 className="mt-2 font-display text-3xl font-semibold text-[#FFF9EE] sm:text-4xl">
            How the Christmas Express Works
          </h2>
        </div>

        <div className="mt-10 grid gap-8 md:grid-cols-3">
          {[
            {
              num: '01.',
              icon: Shield,
              title: 'Claim Your Reserved Seat',
              desc: 'Choose your name from the ten invited friends, pair it with your email, and receive your permanent Marvel holiday identity.',
            },
            {
              num: '02.',
              icon: Mic,
              title: 'Send Text & Voice Wishes',
              desc: 'Write heartfelt letters, record private voice greetings up to 90 seconds, or send both to as many friends as you like.',
            },
            {
              num: '03.',
              icon: Gift,
              title: 'Unwrap at Midnight IST',
              desc: 'Every sender name, letter, and voice note stays strictly sealed on the server until 25 December 2026 at 00:00 IST.',
            },
          ].map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.num}
                className="flex flex-col border-t border-[#E8BC70]/25 pt-6"
              >
                <div className="flex items-center justify-between text-[#E8BC70]">
                  <span className="font-mono text-sm tabular-nums">{step.num}</span>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-display text-xl font-semibold text-[#FFF9EE]">
                  {step.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#FFF9EE]/72">{step.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Secret Gift Preview & Red Mountain Express */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="grid items-stretch gap-8 lg:grid-cols-12">
          <div className="overflow-hidden rounded-2xl border border-[#E8BC70]/20 lg:col-span-6">
            <img
              src={SCENE_ARTWORK.mountainRedTrain}
              alt="Red and gold Christmas Express steam locomotive curving through snowy mountains"
              referrerPolicy="no-referrer"
              loading="lazy"
              className="h-80 w-full object-cover lg:h-full"
            />
          </div>

          <div className="ce-surface flex flex-col justify-between rounded-2xl p-6 sm:p-10 lg:col-span-6">
            <div>
              <p className="text-xs font-medium tracking-wide text-[#E8BC70]">Secret Gift Vault</p>
              <h2 className="mt-2 font-display text-3xl font-semibold text-[#FFF9EE]">
                Sealed Until Christmas Midnight
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#FFF9EE]/75">
                Before the reveal clock reaches zero, your mailbox shows only how many wrapped
                presents are waiting underneath your tree. Not even a single sender name or voice
                recording URL leaves the server until midnight in India.
              </p>

              <div className="mt-8 grid grid-cols-3 gap-4">
                {[
                  { label: 'Parcel One', ribbon: '#C62835' },
                  { label: 'Parcel Two', ribbon: '#E8BC70' },
                  { label: 'Parcel Three', ribbon: '#1E6F56' },
                ].map((gift) => (
                  <motion.div
                    key={gift.label}
                    whileHover={{ y: -4, rotate: [-0.5, 0.5, 0] }}
                    transition={{ duration: 0.25 }}
                    className="flex flex-col items-center justify-center rounded-xl border border-[#E8BC70]/20 bg-[#091815]/70 px-3 py-6 text-center"
                  >
                    <div
                      className="flex h-12 w-12 items-center justify-center rounded-lg"
                      style={{ backgroundColor: `${gift.ribbon}30`, border: `1px solid ${gift.ribbon}` }}
                    >
                      <Lock className="h-5 w-5 text-[#E8BC70]" aria-hidden="true" />
                    </div>
                    <p className="mt-3 text-xs font-medium text-[#FFF9EE]">{gift.label}</p>
                    <p className="mt-0.5 text-[11px] text-[#FFF9EE]/50">Locked</p>
                  </motion.div>
                ))}
              </div>
            </div>

            <div className="mt-8 flex items-center justify-between border-t border-[#E8BC70]/15 pt-5 text-xs text-[#FFF9EE]/65">
              <span>Server-Verified Countdown</span>
              <span className="font-mono text-[#E8BC70]">25 Dec 2026 · 00:00 IST</span>
            </div>
          </div>
        </div>
      </section>

      {/* Marvel Identity Preview */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium tracking-wide text-[#E8BC70]">Collectible Identities</p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-[#FFF9EE] sm:text-4xl">
              Ten Seats, Ten Heroes
            </h2>
          </div>
          <Link
            to="/marvel"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#E8BC70] hover:text-[#FFF9EE] transition-colors whitespace-nowrap"
          >
            <span>View All 10 Characters</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featuredHeroes.map((hero) => (
            <Link
              key={hero.key}
              to="/marvel"
              className="group overflow-hidden rounded-xl border border-[#E8BC70]/18 bg-[#0C211D]/75 transition-transform duration-200 hover:-translate-y-1"
            >
              <div className="aspect-[4/5] w-full overflow-hidden bg-[#091321]">
                <CharacterArtwork
                  characterKey={hero.key}
                  className="h-full w-full transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="p-4">
                <p className="text-xs text-[#E8BC70]">{hero.carriage}</p>
                <h3 className="mt-1 font-display text-lg font-semibold text-[#FFF9EE]">
                  {hero.name}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#FFF9EE]/65 line-clamp-2">
                  {hero.tagline}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Christmas Village Teaser */}
      <section className="mx-auto max-w-6xl px-4 pb-8 pt-6 sm:px-6">
        <div className="relative overflow-hidden rounded-2xl border border-[#E8BC70]/22 bg-[#091321]">
          <img
            src={SCENE_ARTWORK.auroraToyTrain}
            alt="Christmas toy train beneath glowing northern lights"
            referrerPolicy="no-referrer"
            loading="lazy"
            className="h-[340px] w-full object-cover object-center sm:h-[380px]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#091321]/92 via-[#091321]/65 to-[#091321]/20"
          />
          <div className="absolute inset-0 flex flex-col justify-center p-6 sm:p-12">
            <p className="text-xs font-medium tracking-wide text-[#E8BC70]">Shared Holiday World</p>
            <h2 className="mt-2 max-w-lg font-display text-3xl font-semibold text-[#FFF9EE] sm:text-4xl">
              Every Wish Lights Up Our Christmas Village
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#FFF9EE]/80">
              Watch new cottages, cedar trees, street lamps, snowmen, and gift boxes appear as our
              group sends wishes—without ever revealing who sent what.
            </p>
            <div className="mt-6">
              <Link
                to="/village"
                className="ce-btn-gold inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm"
              >
                <span>Explore the Village</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
