import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Gift, Mail, Mic, RefreshCw, Send } from 'lucide-react';
import { apiRequest } from '../services/api.js';
import { useAuth } from '../contexts/AuthContext.jsx';
import { getCharacter } from '../config/characters.js';
import { SCENE_ARTWORK } from '../config/event.js';

export default function MailboxPage() {
  const { counts, eventStatus, pollSummary } = useAuth();
  const [sent, setSent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadSent = async () => {
    try {
      const data = await apiRequest('/api/messages/sent');
      setSent(data.sent || []);
    } catch {
      // handled silently with empty state
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSent();
  }, []);

  const handleManualRefresh = async () => {
    setRefreshing(true);
    await Promise.all([pollSummary(), loadSent()]);
    setRefreshing(false);
  };

  return (
    <div className="relative z-20 mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-12">
      {/* Header visual banner */}
      <div className="relative overflow-hidden rounded-2xl border border-[#E8BC70]/22">
        <img
          src={SCENE_ARTWORK.auroraToyTrain}
          alt="Christmas mail train gliding under the northern lights"
          referrerPolicy="no-referrer"
          className="h-52 w-full object-cover object-center sm:h-60"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#091815] via-[#091815]/60 to-transparent"
        />
        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 p-6 sm:flex-row sm:items-end sm:justify-between sm:p-8">
          <div>
            <p className="text-xs font-medium tracking-wide text-[#E8BC70]">
              Santa’s Express Mailbox · Auto-updates every 10 seconds
            </p>
            <h1 className="mt-1 font-display text-3xl font-semibold text-[#FFF9EE]">
              Holiday Mailroom
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-2 rounded-lg border border-[#E8BC70]/30 bg-[#091815]/75 px-4 py-2 text-xs font-medium text-[#FFF9EE] hover:border-[#E8BC70]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <Link
              to="/send"
              className="ce-btn-primary inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Send Wish</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Aggregate Counters */}
      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        <div className="ce-surface flex items-center justify-between rounded-2xl p-6">
          <div>
            <p className="text-xs text-[#FFF9EE]/65">Sealed Incoming Presents</p>
            <p className="mt-2 font-mono text-4xl font-semibold tabular-nums text-[#E8BC70]">
              {counts.receivedCount}
            </p>
            <p className="mt-1 text-xs text-[#FFF9EE]/60">
              {eventStatus.revealed
                ? 'Unlocked and ready inside My Presents.'
                : 'Sender names remain hidden until 25 Dec, 00:00 IST.'}
            </p>
          </div>
          <Link
            to="/gifts"
            aria-label="Open My Presents"
            className="flex h-14 w-14 items-center justify-center rounded-xl border border-[#E8BC70]/30 bg-[#123D30]/80 text-[#E8BC70] hover:bg-[#1A5141] transition-colors"
          >
            <Gift className="h-6 w-6" />
          </Link>
        </div>

        <div className="ce-surface flex items-center justify-between rounded-2xl p-6">
          <div>
            <p className="text-xs text-[#FFF9EE]/65">Dispatched by You</p>
            <p className="mt-2 font-mono text-4xl font-semibold tabular-nums text-[#FFF9EE]">
              {counts.sentCount}
            </p>
            <p className="mt-1 text-xs text-[#FFF9EE]/60">
              Delivered aboard the Christmas Express mail car.
            </p>
          </div>
          <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-[#E8BC70]/25 bg-[#C62835]/20 text-[#E8BC70]">
            <Mail className="h-6 w-6" />
          </div>
        </div>
      </div>

      {/* Dispatched Letters Log */}
      <section className="mt-10">
        <h2 className="font-display text-2xl font-semibold text-[#FFF9EE]">Your Sent Envelopes</h2>

        {loading ? (
          <p className="mt-4 text-sm text-[#FFF9EE]/60">Checking the mail sack...</p>
        ) : sent.length === 0 ? (
          <div className="ce-surface mt-5 rounded-2xl p-8 text-center">
            <p className="font-display text-xl text-[#FFF9EE]">No wishes dispatched yet</p>
            <p className="mt-2 text-sm text-[#FFF9EE]/65">
              Drop your first secret note or voice recording into Santa’s mailbox.
            </p>
            <Link
              to="/send"
              className="ce-btn-primary mt-5 inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold"
            >
              <Send className="h-4 w-4" />
              <span>Write Your First Wish</span>
            </Link>
          </div>
        ) : (
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {sent.map((item, idx) => {
              const char = getCharacter(item.recipientCharacterKey);
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(idx * 0.05, 0.3) }}
                  className="ce-surface flex items-center justify-between rounded-xl p-5"
                >
                  <div>
                    <p className="text-xs text-[#E8BC70]">To · {char.name}</p>
                    <p className="mt-1 font-display text-lg font-semibold text-[#FFF9EE]">
                      {item.recipientName}
                    </p>
                    <p className="mt-1 text-xs text-[#FFF9EE]/58">
                      {item.hasText && item.hasAudio
                        ? 'Letter & Voice Recording'
                        : item.hasAudio
                          ? 'Voice Recording'
                          : 'Written Letter'}{' '}
                      · {new Date(item.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E8BC70]/25 bg-[#091815]/70 text-[#E8BC70]">
                    {item.hasAudio ? <Mic className="h-4 w-4" /> : <Mail className="h-4 w-4" />}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
