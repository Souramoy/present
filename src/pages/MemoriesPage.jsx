import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { apiRequest } from '../services/api.js';
import { getCharacter } from '../config/characters.js';
import CountdownTimer from '../components/CountdownTimer.jsx';

export default function MemoriesPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiRequest('/api/memories')
      .then((res) => {
        if (active) setData(res);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="relative z-20 mx-auto max-w-5xl px-4 py-16 text-center">
        <p className="font-display text-xl text-[#E8BC70]">Opening the memory album...</p>
      </div>
    );
  }

  return (
    <div className="relative z-20 mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-12">
      <p className="text-xs font-medium tracking-wide text-[#E8BC70]">Post-Reveal Archive</p>
      <h1 className="mt-1 font-display text-3xl font-semibold text-[#FFF9EE] sm:text-4xl">
        Memory Wall
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-[#FFF9EE]/72">
        Selected wishes shared publicly with the sender’s consent after Christmas Midnight IST.
      </p>

      {data?.locked ? (
        <div className="ce-surface mt-8 rounded-2xl p-10 text-center">
          <Lock className="mx-auto h-7 w-7 text-[#E8BC70]" />
          <h2 className="mt-4 font-display text-2xl font-semibold text-[#FFF9EE]">
            Memory Wall Opens at Midnight IST
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#FFF9EE]/68">
            Once wishes are revealed, friends can choose favorite memories to pin here together.
          </p>
          <div className="mt-6 flex justify-center">
            <CountdownTimer revealAt={data.revealAt} compact />
          </div>
        </div>
      ) : (data?.memories || []).length === 0 ? (
        <div className="ce-surface mt-8 rounded-2xl p-10 text-center">
          <p className="font-display text-xl text-[#FFF9EE]">No memories pinned yet</p>
          <p className="mt-2 text-sm text-[#FFF9EE]/65">
            Open your revealed wishes in My Presents to share a favorite note with sender consent.
          </p>
          <Link to="/gifts" className="ce-btn-gold mt-5 inline-block rounded-xl px-5 py-2.5 text-xs">
            Go to My Presents
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          {data.memories.map((m) => (
            <article key={m.id} className="ce-surface rounded-2xl p-6">
              <p className="text-xs text-[#E8BC70]">
                {m.senderName} ({getCharacter(m.senderCharacterKey).name}) &rarr; {m.recipientName}
              </p>
              {m.caption && (
                <h2 className="mt-2 font-display text-xl font-semibold text-[#FFF9EE]">
                  {m.caption}
                </h2>
              )}
              <p className="mt-3 text-sm leading-relaxed text-[#FFF9EE]/82 whitespace-pre-wrap">
                {m.messageText}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
