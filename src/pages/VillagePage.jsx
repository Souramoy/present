import { Link } from 'react-router-dom';
import { Gift, Home, Lamp, Send, Snowflake, Trees } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { SCENE_ARTWORK } from '../config/event.js';

export default function VillagePage() {
  const { eventStatus, user } = useAuth();
  const v = eventStatus.village;

  const houses = Array.from({ length: v.housesUnlocked }, (_, i) => i);
  const trees = Array.from({ length: v.treesUnlocked }, (_, i) => i);
  const lamps = Array.from({ length: v.lampsUnlocked }, (_, i) => i);
  const snowmen = Array.from({ length: v.snowmenUnlocked }, (_, i) => i);

  return (
    <div className="relative z-20 mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium tracking-wide text-[#E8BC70]">
            Shared Progress · {v.stageName}
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[#FFF9EE] sm:text-4xl">
            Our Christmas Village
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#FFF9EE]/72">
            Every secret wish sent by our ten friends lights a new window, plants a pine tree, or
            places a wrapped gift in the square—without ever exposing sender identities.
          </p>
        </div>
        <Link
          to={user ? '/send' : '/register'}
          className="ce-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-3 text-xs font-semibold self-start sm:self-auto whitespace-nowrap"
        >
          <Send className="h-3.5 w-3.5" />
          <span>{user ? 'Grow the Village' : 'Join to Contribute'}</span>
        </Link>
      </div>

      {/* Scenic Aurora Village Canvas */}
      <section className="relative mt-8 overflow-hidden rounded-2xl border border-[#E8BC70]/25 bg-[#091321]">
        <img
          src={SCENE_ARTWORK.heroVillageTrain}
          alt="Snowy Christmas Village skyline"
          referrerPolicy="no-referrer"
          className="h-56 w-full object-cover object-center sm:h-72"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#091321] via-[#091321]/55 to-transparent"
        />
        <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs text-[#E8BC70]">Next Milestone: {v.nextMilestone} wishes</p>
              <p className="mt-1 font-mono text-3xl font-semibold tabular-nums text-[#FFF9EE]">
                {v.totalWishes} {v.totalWishes === 1 ? 'Wish' : 'Wishes'} Lit
              </p>
            </div>
            <div className="w-full max-w-xs">
              <div className="flex justify-between text-xs text-[#FFF9EE]/70 mb-1.5">
                <span>Stage Progress</span>
                <span className="font-mono tabular-nums">{v.progressPercent}%</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-[#123D30]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#C62835] to-[#E8BC70] transition-all duration-500"
                  style={{ width: `${v.progressPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Village Diorama SVG */}
      <section className="ce-surface mt-8 overflow-hidden rounded-2xl p-6 sm:p-8">
        <h2 className="font-display text-xl font-semibold text-[#FFF9EE]">Live Village Square</h2>
        <div className="mt-5 overflow-x-auto rounded-xl border border-[#E8BC70]/18 bg-gradient-to-b from-[#0E1E3A] via-[#133238] to-[#DCE8EE]/15 p-4">
          <svg viewBox="0 0 920 260" className="min-w-[680px] w-full h-auto" role="img" aria-label={`Christmas Village with ${v.housesUnlocked} cottages, ${v.treesUnlocked} trees, ${v.lampsUnlocked} street lamps, and ${v.snowmenUnlocked} snowmen`}>
            {/* Moon */}
            <circle cx="810" cy="48" r="24" fill="#FFF9EE" opacity="0.88" />
            <circle cx="810" cy="48" r="36" fill="#E8BC70" opacity="0.14" />

            {/* Rolling snow hills */}
            <path d="M0 190 Q230 140 460 185 T920 175 L920 260 L0 260 Z" fill="#1C3A45" />
            <path d="M0 210 Q280 180 540 215 T920 205 L920 260 L0 260 Z" fill="#E6EEF2" opacity="0.92" />

            {/* Cottages */}
            {houses.map((idx) => {
              const x = 42 + (idx % 10) * 84;
              const y = idx % 2 === 0 ? 152 : 162;
              return (
                <g key={`h-${idx}`} transform={`translate(${x}, ${y})`}>
                  <rect x="0" y="18" width="46" height="34" rx="2" fill={idx % 2 === 0 ? '#7F1D1D' : '#123D30'} stroke="#E8BC70" strokeWidth="1" />
                  <polygon points="-5,20 23,0 51,20" fill="#FFF9EE" />
                  <rect x="10" y="28" width="9" height="10" fill="#FDE68A" />
                  <rect x="27" y="28" width="9" height="10" fill="#FDE68A" />
                  <rect x="19" y="39" width="8" height="13" fill="#451A03" />
                </g>
              );
            })}

            {/* Trees */}
            {trees.map((idx) => {
              const x = 22 + (idx * 51) % 870;
              const y = 176 + (idx % 3) * 6;
              return (
                <g key={`t-${idx}`} transform={`translate(${x}, ${y})`}>
                  <polygon points="10,0 0,22 20,22" fill="#0F4C3A" />
                  <polygon points="10,8 -3,32 23,32" fill="#123D30" />
                  <rect x="8" y="32" width="4" height="6" fill="#5C3A21" />
                  <circle cx="10" cy="0" r="2" fill="#E8BC70" />
                </g>
              );
            })}

            {/* Street lamps */}
            {lamps.map((idx) => {
              const x = 68 + (idx * 64) % 820;
              return (
                <g key={`l-${idx}`} transform={`translate(${x}, 182)`}>
                  <rect x="2" y="4" width="2" height="28" fill="#1F2937" />
                  <circle cx="3" cy="3" r="5" fill="#E8BC70" opacity="0.35" />
                  <circle cx="3" cy="3" r="2.6" fill="#FFF9EE" />
                </g>
              );
            })}

            {/* Snowmen */}
            {snowmen.map((idx) => {
              const x = 110 + (idx * 102) % 720;
              return (
                <g key={`s-${idx}`} transform={`translate(${x}, 212)`}>
                  <circle cx="8" cy="18" r="8" fill="#FFF9EE" />
                  <circle cx="8" cy="7" r="5.5" fill="#FFF9EE" />
                  <rect x="3" y="-1" width="10" height="3" fill="#C62835" />
                  <circle cx="6.5" cy="6" r="1" fill="#091815" />
                  <circle cx="9.5" cy="6" r="1" fill="#091815" />
                </g>
              );
            })}
          </svg>
        </div>

        {/* Unlocked Element Counters */}
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-5">
          {[
            { label: 'Cottages', val: v.housesUnlocked, icon: Home },
            { label: 'Pine Trees', val: v.treesUnlocked, icon: Trees },
            { label: 'Street Lamps', val: v.lampsUnlocked, icon: Lamp },
            { label: 'Snowmen', val: v.snowmenUnlocked, icon: Snowflake },
            { label: 'Gifts Placed', val: v.giftsPlaced, icon: Gift },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="rounded-xl border border-[#E8BC70]/15 bg-[#091815]/60 p-4">
                <Icon className="h-4 w-4 text-[#E8BC70]" />
                <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#FFF9EE]">
                  {stat.val}
                </p>
                <p className="text-xs text-[#FFF9EE]/60">{stat.label}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
