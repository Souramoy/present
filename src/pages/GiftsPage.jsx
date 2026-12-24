import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Gift, Lock, Play, Send, Share2, Sparkles } from 'lucide-react';
import { apiRequest } from '../services/api.js';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { getCharacter } from '../config/characters.js';
import { REACTION_EMOJIS } from '../config/event.js';
import { playGiftUnwrapSound } from '../utils/sound.js';
import CountdownTimer from '../components/CountdownTimer.jsx';
import CharacterArtwork from '../components/CharacterArtwork.jsx';

export default function GiftsPage() {
  const { user, refreshEventStatus, pollSummary } = useAuth();
  const { soundEnabled, volume } = usePreferences();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openedIds, setOpenedIds] = useState(() => new Set());
  const [activeIndex, setActiveIndex] = useState(null);
  const [audioUrls, setAudioUrls] = useState({});
  const [audioLoading, setAudioLoading] = useState({});
  const [sharingId, setSharingId] = useState(null);
  const [shareCaption, setShareCaption] = useState('');
  const [shareConsent, setShareConsent] = useState(false);
  const [shareFeedback, setShareFeedback] = useState('');

  const loadGifts = useCallback(async () => {
    setError('');
    try {
      const res = await apiRequest('/api/gifts');
      setData(res);
    } catch (err) {
      setError(err.message || 'Unable to load your presents.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGifts();
  }, [loadGifts]);

  const openGift = (gift, idx) => {
    setOpenedIds((prev) => new Set(prev).add(gift.id));
    setActiveIndex(idx);
    setShareFeedback('');
    if (soundEnabled) playGiftUnwrapSound(volume);
  };

  const fetchAudioUrl = async (giftId) => {
    setAudioLoading((prev) => ({ ...prev, [giftId]: true }));
    try {
      const res = await apiRequest(`/api/gifts/${giftId}/audio`);
      setAudioUrls((prev) => ({ ...prev, [giftId]: res.url }));
    } catch (err) {
      setError(err.message || 'Could not load voice recording.');
    } finally {
      setAudioLoading((prev) => ({ ...prev, [giftId]: false }));
    }
  };

  const handleReact = async (giftId, emoji) => {
    try {
      await apiRequest(`/api/gifts/${giftId}/react`, { method: 'POST', body: { emoji } });
      await loadGifts();
    } catch (err) {
      setError(err.message || 'Could not save reaction.');
    }
  };

  const handleShareMemory = async (giftId) => {
    if (!shareConsent) return setError('Please confirm sender consent before adding to the Memory Wall.');
    try {
      await apiRequest('/api/memories/share', {
        method: 'POST',
        body: { messageId: giftId, caption: shareCaption, senderConsent: true },
      });
      setShareFeedback('Shared to the Memory Wall!');
      setSharingId(null);
      setShareCaption('');
      setShareConsent(false);
      await loadGifts();
    } catch (err) {
      setError(err.message || 'Could not share this memory.');
    }
  };

  if (loading) {
    return (
      <div className="relative z-20 mx-auto max-w-5xl px-4 py-16 text-center">
        <p className="font-display text-xl text-[#E8BC70]">Checking underneath the tree...</p>
      </div>
    );
  }

  const revealed = Boolean(data?.revealed);
  const gifts = data?.gifts || [];
  const boxes = data?.boxes || [];
  const activeGift = activeIndex !== null ? gifts[activeIndex] : null;
  const activeChar = activeGift ? getCharacter(activeGift.senderCharacterKey) : null;

  return (
    <div className="relative z-20 mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium tracking-wide text-[#E8BC70]">
            {revealed ? 'Christmas Reveal Unlocked' : 'Sealed Gift Vault'}
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[#FFF9EE] sm:text-4xl">
            My Presents
          </h1>
        </div>
        <Link
          to="/send"
          className="ce-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold self-start sm:self-auto"
        >
          <Send className="h-3.5 w-3.5" />
          <span>Send Another Wish</span>
        </Link>
      </div>

      {error && (
        <div role="alert" className="mt-5 rounded-xl border border-[#C62835]/60 bg-[#C62835]/20 px-4 py-3 text-sm text-[#FFF9EE]">
          {error}
        </div>
      )}

      {shareFeedback && (
        <div role="status" className="mt-5 rounded-xl border border-[#2F9E74]/50 bg-[#123D30]/80 px-4 py-3 text-sm text-[#E8BC70]">
          {shareFeedback}{' '}
          <Link to="/memories" className="underline ml-2">
            View Memory Wall
          </Link>
        </div>
      )}

      {/* PRE-REVEAL STATE */}
      {!revealed && (
        <div className="mt-8 space-y-8">
          <div className="ce-surface rounded-2xl p-6 text-center sm:p-10">
            <p className="text-xs text-[#E8BC70]">Server-Controlled Countdown</p>
            <h2 className="mt-2 font-display text-2xl font-semibold text-[#FFF9EE] sm:text-3xl">
              Your {data?.totalReceived || 0} {data?.totalReceived === 1 ? 'Wish Is' : 'Wishes Are'} Safely Sealed
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-[#FFF9EE]/72">
              Sender identities, written letters, and voice recordings stay locked on the server
              until 25 December 2026 at 00:00 IST.
            </p>
            <div className="mt-7 flex justify-center">
              <CountdownTimer
                revealAt={data?.revealAt}
                onUnlock={() => {
                  refreshEventStatus();
                  pollSummary();
                  loadGifts();
                }}
              />
            </div>
          </div>

          {boxes.length === 0 ? (
            <div className="ce-surface rounded-2xl p-10 text-center">
              <p className="font-display text-xl text-[#FFF9EE]">No presents under your tree yet</p>
              <p className="mt-2 text-sm text-[#FFF9EE]/65">
                Share the Christmas Express link with your friends and send your own wishes while you wait!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {boxes.map((box) => (
                <motion.div
                  key={box.boxNumber}
                  whileHover={{ y: -4, rotate: [-0.8, 0.8, 0] }}
                  transition={{ duration: 0.25 }}
                  className="ce-surface flex flex-col items-center justify-center rounded-2xl p-6 text-center"
                >
                  <div className="flex h-16 w-16 items-center justify-center rounded-xl border border-[#E8BC70]/35 bg-gradient-to-br from-[#C62835]/40 to-[#091815]">
                    <Lock className="h-6 w-6 text-[#E8BC70]" />
                  </div>
                  <p className="mt-4 font-display text-lg font-semibold text-[#FFF9EE]">
                    Gift #{box.boxNumber}
                  </p>
                  <p className="mt-1 text-xs text-[#FFF9EE]/55">Locked until midnight IST</p>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* POST-REVEAL STATE */}
      {revealed && (
        <div className="mt-8 space-y-8">
          {gifts.length === 0 ? (
            <div className="ce-surface rounded-2xl p-10 text-center">
              <p className="font-display text-xl text-[#FFF9EE]">No wishes arrived yet</p>
              <p className="mt-2 text-sm text-[#FFF9EE]/65">
                Check back soon — your friends can still board wishes on the Express!
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {gifts.map((gift, idx) => {
                  const isOpened = openedIds.has(gift.id);
                  const char = getCharacter(gift.senderCharacterKey);
                  return (
                    <button
                      key={gift.id}
                      type="button"
                      onClick={() => openGift(gift, idx)}
                      className={`group flex flex-col items-center justify-center rounded-2xl border p-5 text-center transition-all duration-200 hover:-translate-y-1 ${
                        activeIndex === idx
                          ? 'border-[#E8BC70] bg-[#123D30]/85'
                          : 'border-[#E8BC70]/25 bg-[#0C211D]/70 hover:border-[#E8BC70]/60'
                      }`}
                    >
                      <div
                        className="flex h-14 w-14 items-center justify-center rounded-xl transition-transform group-hover:scale-105"
                        style={{
                          background: isOpened
                            ? `linear-gradient(135deg, ${char.primaryColor}80, #091815)`
                            : 'linear-gradient(135deg, #C62835, #7F1D1D)',
                          border: '1px solid rgba(232,188,112,0.5)',
                        }}
                      >
                        {isOpened ? (
                          <Sparkles className="h-6 w-6 text-[#E8BC70]" />
                        ) : (
                          <Gift className="h-6 w-6 text-[#FFF9EE]" />
                        )}
                      </div>
                      <p className="mt-3 font-display text-base font-semibold text-[#FFF9EE]">
                        {isOpened ? gift.senderName : `Unwrap Gift #${idx + 1}`}
                      </p>
                      <p className="mt-0.5 text-xs text-[#E8BC70]/85">
                        {isOpened ? char.name : 'Tap to reveal'}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Active Opened Gift Modal/Stage */}
              <AnimatePresence mode="wait">
                {activeGift && activeChar && (
                  <motion.div
                    key={activeGift.id}
                    initial={{ opacity: 0, scale: 0.96, y: 12 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                    className="relative overflow-hidden rounded-2xl border border-[#E8BC70]/40 bg-[#0C211D]/92"
                  >
                    <div className="grid items-stretch lg:grid-cols-12">
                      <div className="h-64 overflow-hidden bg-[#091321] lg:col-span-4 lg:h-auto">
                        <CharacterArtwork
                          characterKey={activeGift.senderCharacterKey}
                          className="h-full w-full"
                        />
                      </div>

                      <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-8">
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs font-medium text-[#E8BC70]">
                              From {activeChar.name} · {activeChar.carriage}
                            </p>
                            <span className="text-xs text-[#FFF9EE]/50">
                              {new Date(activeGift.createdAt).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </span>
                          </div>
                          <h2 className="mt-1 font-display text-3xl font-semibold text-[#FFF9EE]">
                            {activeGift.senderName}
                          </h2>

                          {activeGift.messageText && (
                            <p className="mt-5 whitespace-pre-wrap text-base leading-relaxed text-[#FFF9EE]/90">
                              {activeGift.messageText}
                            </p>
                          )}

                          {activeGift.hasAudio && (
                            <div className="mt-6 rounded-xl border border-[#E8BC70]/25 bg-[#091815]/70 p-4">
                              {audioUrls[activeGift.id] ? (
                                <audio controls src={audioUrls[activeGift.id]} className="w-full" />
                              ) : (
                                <button
                                  type="button"
                                  disabled={audioLoading[activeGift.id]}
                                  onClick={() => fetchAudioUrl(activeGift.id)}
                                  className="inline-flex items-center gap-2 rounded-lg bg-[#E8BC70] px-4 py-2 text-xs font-semibold text-[#091815]"
                                >
                                  <Play className="h-3.5 w-3.5" />
                                  <span>
                                    {audioLoading[activeGift.id]
                                      ? 'Unlocking Voice Note...'
                                      : 'Play Voice Recording'}
                                  </span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Reactions & Next Gift */}
                        <div className="mt-8 space-y-4 border-t border-[#E8BC70]/15 pt-5">
                          <div className="flex flex-wrap items-center justify-between gap-4">
                            <div className="flex flex-wrap items-center gap-2">
                              {REACTION_EMOJIS.map((emoji) => {
                                const myReaction = activeGift.reactions?.some(
                                  (r) => r.userId === user?.id && r.emoji === emoji
                                );
                                return (
                                  <button
                                    key={emoji}
                                    type="button"
                                    onClick={() => handleReact(activeGift.id, emoji)}
                                    aria-label={`React with ${emoji}`}
                                    className={`rounded-lg border px-2.5 py-1.5 text-base transition-transform hover:scale-110 ${
                                      myReaction
                                        ? 'border-[#E8BC70] bg-[#E8BC70]/20'
                                        : 'border-[#E8BC70]/20 bg-[#091815]/60'
                                    }`}
                                  >
                                    {emoji}
                                  </button>
                                );
                              })}
                            </div>

                            <div className="flex items-center gap-3">
                              {!activeGift.sharedToWall && (
                                <button
                                  type="button"
                                  onClick={() => setSharingId(activeGift.id)}
                                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E8BC70] hover:underline"
                                >
                                  <Share2 className="h-3.5 w-3.5" />
                                  <span>Share Memory</span>
                                </button>
                              )}
                              {activeIndex < gifts.length - 1 && (
                                <button
                                  type="button"
                                  onClick={() => openGift(gifts[activeIndex + 1], activeIndex + 1)}
                                  className="ce-btn-gold rounded-lg px-4 py-2 text-xs"
                                >
                                  Open Next Gift &rarr;
                                </button>
                              )}
                            </div>
                          </div>

                          {sharingId === activeGift.id && (
                            <div className="rounded-xl border border-[#E8BC70]/25 bg-[#091815]/80 p-4 space-y-3">
                              <input
                                type="text"
                                placeholder="Add a short caption for the Memory Wall..."
                                value={shareCaption}
                                onChange={(e) => setShareCaption(e.target.value)}
                                className="ce-input text-sm"
                                maxLength={220}
                              />
                              <label className="flex items-center gap-2 text-xs text-[#FFF9EE]/80">
                                <input
                                  type="checkbox"
                                  checked={shareConsent}
                                  onChange={(e) => setShareConsent(e.target.checked)}
                                />
                                <span>I confirm the sender agreed to share this memory with the group.</span>
                              </label>
                              <div className="flex items-center gap-3">
                                <button
                                  type="button"
                                  onClick={() => handleShareMemory(activeGift.id)}
                                  className="ce-btn-gold rounded-lg px-4 py-2 text-xs"
                                >
                                  Post to Memory Wall
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setSharingId(null)}
                                  className="text-xs text-[#FFF9EE]/60"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </>
          )}
        </div>
      )}
    </div>
  );
}
