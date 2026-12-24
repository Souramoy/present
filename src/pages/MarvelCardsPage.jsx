import { useEffect, useState } from 'react';
import { apiRequest } from '../services/api.js';
import { getCharacter } from '../config/characters.js';
import { PREDEFINED_FRIENDS } from '../config/friends.js';
import CharacterArtwork from '../components/CharacterArtwork.jsx';

export default function MarvelCardsPage() {
  const [identities, setIdentities] = useState(
    PREDEFINED_FRIENDS.map((f) => ({ name: f.name, characterKey: f.characterKey, claimed: false }))
  );

  useEffect(() => {
    let active = true;
    apiRequest('/api/identities')
      .then((data) => {
        if (active && Array.isArray(data.identities)) setIdentities(data.identities);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="relative z-20 mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="max-w-2xl">
        <p className="text-xs font-medium tracking-wide text-[#E8BC70]">
          Collectible Roster · Fixed for the Entire Event
        </p>
        <h1 className="mt-1 font-display text-3xl font-semibold text-[#FFF9EE] sm:text-4xl">
          Marvel Holiday Identities
        </h1>
        <p className="mt-2 text-sm text-[#FFF9EE]/72">
          Each of the ten Christmas Express friends rides in their own themed carriage with a
          permanently assigned Marvel collectible card.
        </p>
      </div>

      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[...identities]
          .sort((a, b) => Number(Boolean(getCharacter(b.characterKey).image)) - Number(Boolean(getCharacter(a.characterKey).image)))
          .map((item) => {
            const char = getCharacter(item.characterKey);
            return (
              <article
                key={item.name}
                className="group flex flex-col overflow-hidden rounded-2xl border border-[#E8BC70]/22 bg-[#0C211D]/82 transition-transform duration-200 hover:-translate-y-1"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#091321]">
                  <CharacterArtwork
                    characterKey={item.characterKey}
                    className="h-full w-full transition-transform duration-300 group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0C211D] to-transparent"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#E8BC70]">
                      <span>{char.carriage}</span>
                      <span className="text-[#FFF9EE]/60">
                        {item.claimed ? 'Claimed' : 'Available'}
                      </span>
                    </div>
                    <h2 className="mt-1.5 font-display text-2xl font-semibold text-[#FFF9EE]">
                      {char.name}
                    </h2>
                    <p className="mt-0.5 text-xs font-medium text-[#E8BC70]/90">
                      Passenger: {item.name} · {char.title}
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-[#FFF9EE]/72">
                      {char.description}
                    </p>
                  </div>
                  <div className="mt-4 space-y-2 border-t border-[#E8BC70]/15 pt-3 text-xs">
                    <p className="italic text-[#FFF9EE]/65">&ldquo;{char.holidayQuote}&rdquo;</p>
                    <p className="font-mono text-[#E8BC70]">{char.powerStat}</p>
                  </div>
                </div>
              </article>
            );
          })}
      </div>
    </div>
  );
}
