import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { RotateCw, Snowflake, Trophy } from 'lucide-react';
import { QUIZ_QUESTIONS, WHEEL_CHALLENGES } from '../config/event.js';
import { apiRequest } from '../services/api.js';
import { useAuth } from '../contexts/AuthContext.jsx';
import { usePreferences } from '../contexts/PreferencesContext.jsx';
import { getCharacter } from '../config/characters.js';
import { playChime, playWheelTickSound } from '../utils/sound.js';

export default function ArcadePage() {
  const { user } = useAuth();
  const { soundEnabled, volume } = usePreferences();
  const [tab, setTab] = useState('quiz'); // quiz | wheel | globe

  // Quiz state
  const [answers, setAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [quizError, setQuizError] = useState('');
  const [submittingQuiz, setSubmittingQuiz] = useState(false);

  // Wheel state
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [selectedChallenge, setSelectedChallenge] = useState(null);

  // Snow globe state
  const [shakeCount, setShakeCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    apiRequest('/api/quiz/leaderboard')
      .then((data) => setLeaderboard(data.leaderboard || []))
      .catch(() => {});
  }, [user]);

  const handleSubmitQuiz = async () => {
    setQuizError('');
    if (!user) return setQuizError('Sign in to save your score to the group leaderboard.');
    setSubmittingQuiz(true);
    try {
      const res = await apiRequest('/api/quiz/submit', { method: 'POST', body: { answers } });
      setQuizResult(res);
      setLeaderboard(res.leaderboard || []);
      if (soundEnabled) playChime(volume);
    } catch (err) {
      setQuizError(err.message || 'Could not grade quiz.');
    } finally {
      setSubmittingQuiz(false);
    }
  };

  const spinWheel = () => {
    if (spinning) return;
    setSpinning(true);
    setSelectedChallenge(null);
    const slice = 360 / WHEEL_CHALLENGES.length;
    const winIdx = Math.floor(Math.random() * WHEEL_CHALLENGES.length);
    const extraTurns = 5 * 360;
    const targetRotation = rotation + extraTurns + (360 - winIdx * slice - slice / 2);
    setRotation(targetRotation);
    if (soundEnabled) playWheelTickSound(volume);

    window.setTimeout(() => {
      setSpinning(false);
      setSelectedChallenge(WHEEL_CHALLENGES[winIdx]);
      if (soundEnabled) playChime(volume);
    }, 3000);
  };

  const userChar = getCharacter(user?.characterKey || 'iron-man');

  return (
    <div className="relative z-20 mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium tracking-wide text-[#E8BC70]">Holiday Entertainment Car</p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-[#FFF9EE] sm:text-4xl">
            Christmas Express Arcade
          </h1>
        </div>

        {/* Interactive segmented control */}
        <div className="flex items-center gap-1 rounded-xl border border-[#E8BC70]/20 bg-[#091815]/80 p-1">
          {[
            { id: 'quiz', label: 'Trivia Quiz' },
            { id: 'wheel', label: 'Spin Wheel' },
            { id: 'globe', label: 'Snow Globe' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                tab === item.id
                  ? 'bg-[#E8BC70] text-[#091815]'
                  : 'text-[#FFF9EE]/75 hover:text-[#FFF9EE]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: QUIZ */}
      {tab === 'quiz' && (
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <div className="ce-surface rounded-2xl p-6 sm:p-8 lg:col-span-8">
            <h2 className="font-display text-2xl font-semibold text-[#FFF9EE]">
              Christmas &amp; Marvel Trivia
            </h2>
            <p className="mt-1 text-sm text-[#FFF9EE]/65">
              Ten questions spanning movies, music, traditions, and Marvel lore.
            </p>

            {quizError && (
              <p role="alert" className="mt-4 rounded-lg border border-[#C62835]/60 bg-[#C62835]/20 px-4 py-2.5 text-xs text-[#FFF9EE]">
                {quizError}
              </p>
            )}

            {quizResult && (
              <div role="status" className="mt-5 rounded-xl border border-[#E8BC70]/40 bg-[#123D30]/80 p-5">
                <p className="font-display text-2xl font-semibold text-[#E8BC70]">
                  You scored {quizResult.score} / {quizResult.totalQuestions}
                </p>
                <p className="mt-1 text-xs text-[#FFF9EE]/80">
                  Your result has been recorded on the Christmas Express leaderboard.
                </p>
              </div>
            )}

            <div className="mt-6 space-y-6">
              {QUIZ_QUESTIONS.map((q, idx) => (
                <fieldset key={q.id} className="border-t border-[#E8BC70]/15 pt-5">
                  <legend className="text-sm font-semibold text-[#FFF9EE]">
                    <span className="font-mono text-xs text-[#E8BC70] mr-2">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    {q.question}
                    <span className="ml-2 text-xs font-normal text-[#FFF9EE]/50">({q.category})</span>
                  </legend>
                  <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                    {q.options.map((opt, optIdx) => {
                      const chosen = answers[q.id] === optIdx;
                      return (
                        <label
                          key={opt}
                          className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-xs transition-colors ${
                            chosen
                              ? 'border-[#E8BC70] bg-[#E8BC70]/18 text-[#FFF9EE]'
                              : 'border-[#E8BC70]/18 bg-[#091815]/60 text-[#FFF9EE]/80 hover:border-[#E8BC70]/45'
                          }`}
                        >
                          <input
                            type="radio"
                            name={q.id}
                            checked={chosen}
                            onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                            className="accent-[#E8BC70]"
                          />
                          <span>{opt}</span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              ))}
            </div>

            <div className="mt-8 flex items-center justify-between gap-4">
              {!user ? (
                <Link to="/login" className="text-xs font-medium text-[#E8BC70] hover:underline">
                  Sign in to submit your score &rarr;
                </Link>
              ) : (
                <span className="text-xs text-[#FFF9EE]/55 tabular-nums">
                  {Object.keys(answers).length} / {QUIZ_QUESTIONS.length} answered
                </span>
              )}
              <button
                type="button"
                disabled={submittingQuiz || Object.keys(answers).length === 0}
                onClick={handleSubmitQuiz}
                className="ce-btn-primary rounded-xl px-6 py-3 text-sm font-semibold disabled:opacity-50"
              >
                {submittingQuiz ? 'Scoring...' : 'Submit Answers'}
              </button>
            </div>
          </div>

          <aside className="ce-surface rounded-2xl p-6 lg:col-span-4 self-start">
            <div className="flex items-center gap-2 text-[#E8BC70]">
              <Trophy className="h-5 w-5" />
              <h3 className="font-display text-xl font-semibold text-[#FFF9EE]">Leaderboard</h3>
            </div>
            {!user ? (
              <p className="mt-4 text-xs text-[#FFF9EE]/65">
                Sign in to view the group trivia leaderboard.
              </p>
            ) : leaderboard.length === 0 ? (
              <p className="mt-4 text-xs text-[#FFF9EE]/65">
                No scores yet. Be the first friend on the board!
              </p>
            ) : (
              <ol className="mt-5 space-y-3">
                {leaderboard.map((row, idx) => (
                  <li
                    key={row.name}
                    className="flex items-center justify-between border-b border-[#E8BC70]/12 pb-3 text-sm"
                  >
                    <div>
                      <p className="font-medium text-[#FFF9EE]">
                        <span className="font-mono text-xs text-[#E8BC70] mr-2">#{idx + 1}</span>
                        {row.name}
                      </p>
                      <p className="text-[11px] text-[#FFF9EE]/50">
                        {getCharacter(row.characterKey).name} · {row.attempts} {row.attempts === 1 ? 'try' : 'tries'}
                      </p>
                    </div>
                    <span className="font-mono font-semibold tabular-nums text-[#E8BC70]">
                      {row.bestScore}/{row.totalQuestions}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </aside>
        </div>
      )}

      {/* TAB 2: SPIN THE WHEEL */}
      {tab === 'wheel' && (
        <div className="ce-surface mt-8 flex flex-col items-center rounded-2xl p-6 sm:p-10 text-center">
          <h2 className="font-display text-2xl font-semibold text-[#FFF9EE]">
            Spin the Christmas Wheel
          </h2>
          <p className="mt-2 max-w-md text-sm text-[#FFF9EE]/70">
            Give the festive wheel a spin for a playful challenge to include in your next wish!
          </p>

          <div className="relative mt-8 h-72 w-72 sm:h-80 sm:w-80">
            {/* Pointer */}
            <div
              aria-hidden="true"
              className="absolute left-1/2 -top-3 z-10 h-0 w-0 -translate-x-1/2 border-x-[12px] border-t-[20px] border-x-transparent border-t-[#E8BC70]"
            />
            <motion.svg
              viewBox="0 0 200 200"
              className="h-full w-full drop-shadow-xl"
              animate={{ rotate: rotation }}
              transition={{ duration: 3, ease: [0.16, 1, 0.3, 1] }}
            >
              {WHEEL_CHALLENGES.map((item, idx) => {
                const count = WHEEL_CHALLENGES.length;
                const a1 = ((idx * 360) / count - 90) * (Math.PI / 180);
                const a2 = (((idx + 1) * 360) / count - 90) * (Math.PI / 180);
                const x1 = 100 + 96 * Math.cos(a1);
                const y1 = 100 + 96 * Math.sin(a1);
                const x2 = 100 + 96 * Math.cos(a2);
                const y2 = 100 + 96 * Math.sin(a2);
                const mid = ((idx + 0.5) * 360) / count - 90;
                return (
                  <g key={item.id}>
                    <path
                      d={`M100,100 L${x1},${y1} A96,96 0 0,1 ${x2},${y2} Z`}
                      fill={item.color}
                      stroke="#E8BC70"
                      strokeWidth="1.2"
                    />
                    <text
                      x="100"
                      y="100"
                      fill="#FFF9EE"
                      fontSize="7.2"
                      fontWeight="600"
                      textAnchor="end"
                      transform={`rotate(${mid} 100 100) translate(86, 2)`}
                    >
                      {item.label}
                    </text>
                  </g>
                );
              })}
              <circle cx="100" cy="100" r="14" fill="#E8BC70" stroke="#091815" strokeWidth="2" />
            </motion.svg>
          </div>

          <button
            type="button"
            onClick={spinWheel}
            disabled={spinning}
            className="ce-btn-primary mt-8 inline-flex items-center gap-2 rounded-xl px-7 py-3.5 text-sm font-semibold disabled:opacity-50"
          >
            <RotateCw className={`h-4 w-4 ${spinning ? 'animate-spin' : ''}`} />
            <span>{spinning ? 'Spinning...' : 'Spin the Wheel'}</span>
          </button>

          {selectedChallenge && (
            <div role="status" className="mt-6 max-w-md rounded-xl border border-[#E8BC70]/40 bg-[#091815]/80 p-5">
              <p className="text-xs text-[#E8BC70]">Your Challenge</p>
              <h3 className="mt-1 font-display text-2xl font-semibold text-[#FFF9EE]">
                {selectedChallenge.label}
              </h3>
              <p className="mt-2 text-sm text-[#FFF9EE]/78">{selectedChallenge.prompt}</p>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PERSONAL SNOW GLOBE */}
      {tab === 'globe' && (
        <div className="ce-surface mt-8 flex flex-col items-center rounded-2xl p-6 sm:p-10 text-center">
          <h2 className="font-display text-2xl font-semibold text-[#FFF9EE]">
            {user ? `${user.name}’s Snow Globe` : 'Personal Snow Globe'}
          </h2>
          <p className="mt-2 max-w-md text-sm text-[#FFF9EE]/70">
            Themed for {userChar.name} aboard the {userChar.carriage}. Give it a shake to swirl the snow!
          </p>

          <motion.div
            key={shakeCount}
            animate={shakeCount > 0 ? { rotate: [0, -6, 6, -4, 4, 0] } : {}}
            transition={{ duration: 0.6 }}
            className="relative mt-8 flex h-64 w-64 items-center justify-center overflow-hidden rounded-full border-4 border-[#E8BC70]/40 shadow-2xl"
            style={{
              background: `radial-gradient(circle at 35% 25%, rgba(255,249,238,0.28), ${userChar.primaryColor}55 55%, #091321 95%)`,
            }}
          >
            {Array.from({ length: 22 }).map((_, i) => (
              <motion.span
                key={`${shakeCount}-${i}`}
                initial={{ y: shakeCount > 0 ? 40 : -20, x: (i % 7) * 18 - 54, opacity: 0.9 }}
                animate={{
                  y: [shakeCount > 0 ? -70 : -15, 110],
                  x: [(i % 7) * 18 - 54, ((i * 3) % 7) * 16 - 48],
                  opacity: [0.95, 0.25],
                }}
                transition={{ duration: 2.8 + (i % 4) * 0.7, repeat: Infinity, delay: (i % 6) * 0.3 }}
                className="absolute h-2 w-2 rounded-full bg-[#FFF9EE]"
              />
            ))}
            <div className="relative z-10 px-6 text-center">
              <p className="font-display text-2xl font-semibold text-[#FFF9EE]">
                {user?.name || 'Passenger'}
              </p>
              <p className="mt-1 text-xs text-[#E8BC70]">{userChar.name}</p>
              <p className="mt-3 text-[11px] italic text-[#FFF9EE]/75">
                &ldquo;{userChar.holidayQuote}&rdquo;
              </p>
            </div>
          </motion.div>
          <div className="h-8 w-44 -mt-3 rounded-b-xl border border-[#E8BC70]/35 bg-gradient-to-b from-[#451A03] to-[#1C0A00]" />

          <button
            type="button"
            onClick={() => {
              setShakeCount((c) => c + 1);
              if (soundEnabled) playChime(volume);
            }}
            className="ce-btn-gold mt-6 inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm"
          >
            <Snowflake className="h-4 w-4" />
            <span>Shake Snow Globe</span>
          </button>
        </div>
      )}
    </div>
  );
}
