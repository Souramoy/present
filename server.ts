import 'dotenv/config';
import express from 'express';
import cookieParser from 'cookie-parser';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

import {
  isRevealUnlocked,
  validateRegistrationInput,
  validateEmail,
  validateAudioConstraints,
  validateWishInput,
  sanitizeGiftListForResponse,
  gradeQuizSubmission,
} from './lib/rules.js';
import {
  isBlobConfigured,
  createSignedAudioUpload,
  verifyAudioObject,
  createSignedAudioReadUrl,
} from './lib/blob.ts';
import {
  SESSION_COOKIE_NAME,
  ADMIN_COOKIE_NAME,
  SESSION_TTL_MS,
  ADMIN_TTL_MS,
  hashPassword,
  verifyPassword,
  generateSessionToken,
  hashToken,
  signAdminCookieValue,
  verifyAdminCookieValue,
  timingSafeEqualStrings,
  buildCookieHeader,
  appendSetCookie,
  isValidCsrfRequest,
  checkRateLimit,
} from './lib/auth.js';
import {
  getStorageMode,
  getEventSettings,
  updateEventSettings,
  listFriendIdentities,
  registerUserTransaction,
  findUserForLogin,
  createSession,
  getUserBySessionTokenHash,
  deleteSessionByTokenHash,
  getUserPasswordHash,
  updateUserPasswordHash,
  listRecipients,
  userExists,
  createMessageTransaction,
  getPublicCountsAndVillage,
  getUserMessageCounts,
  getSentMessages,
  getReceivedGiftsRaw,
  getMessageForRecipient,
  upsertReaction,
  saveQuizScore,
  getQuizLeaderboard,
  shareMemory,
  listSharedMemories,
  getAdminConfigHash,
  claimAdminPasswordHash,
  getAdminParticipants,
  setUserDisabledStatus,
} from './lib/db.js';
import { QUIZ_QUESTIONS, REACTION_EMOJIS } from './src/config/event.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
export default app;
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

// Basic security headers (avoid X-Frame-Options so AI Studio iframe preview works)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// CSRF protection on cookie-authenticated API mutations
app.use('/api', (req, res, next) => {
  if (!isValidCsrfRequest(req)) {
    return res.status(403).json({ error: 'Invalid request origin.' });
  }
  return next();
});

function getClientKey(req: express.Request, scope: string) {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  return `${scope}:${ip}`;
}

async function getAuthenticatedUser(req: express.Request) {
  const token = req.cookies?.[SESSION_COOKIE_NAME];
  if (!token) return null;
  const user = await getUserBySessionTokenHash(hashToken(token));
  if (!user || user.is_disabled) return null;
  return user;
}

function isAdminAuthenticated(req: express.Request) {
  const adminCookie = req.cookies?.[ADMIN_COOKIE_NAME];
  return verifyAdminCookieValue(adminCookie);
}

async function requireAuth(req: express.Request, res: express.Response, next: express.NextFunction) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Please sign in to board the Christmas Express.' });
    }
    (req as express.Request & { user?: typeof user }).user = user;
    return next();
  } catch (err) {
    console.error('Auth middleware error:', (err as Error).message);
    return res.status(500).json({ error: 'Authentication check failed.' });
  }
}

function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  if (!isAdminAuthenticated(req)) {
    return res.status(403).json({ error: 'Admin authorization required.' });
  }
  return next();
}

function formatUserResponse(user: Record<string, unknown>) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    characterKey: user.character_key,
    createdAt: user.created_at,
  };
}

// ---------- Public Event Status & Identities ----------

app.get('/api/event/status', async (_req, res) => {
  try {
    const [settings, stats] = await Promise.all([getEventSettings(), getPublicCountsAndVillage()]);
    const nowIso = new Date().toISOString();
    const revealed = isRevealUnlocked(settings.reveal_at, nowIso);
    res.json({
      eventName: settings.event_name,
      revealAt: new Date(settings.reveal_at).toISOString(),
      serverNow: nowIso,
      revealed,
      registrationEnabled: Boolean(settings.registration_enabled),
      eventEnabled: Boolean(settings.event_enabled),
      blobConfigured: isBlobConfigured(),
      storageMode: getStorageMode(),
      counts: {
        registeredCount: stats.registeredCount,
        totalWishes: stats.totalWishes,
        totalSeats: stats.totalSeats,
      },
      village: stats.village,
    });
  } catch (err) {
    console.error('event/status error:', (err as Error).message);
    res.status(500).json({ error: 'Unable to load event status.' });
  }
});

app.get('/api/identities', async (_req, res) => {
  try {
    const rows = await listFriendIdentities();
    res.json({
      identities: rows.map((r: Record<string, unknown>) => ({
        id: r.id,
        name: r.name,
        characterKey: r.character_key,
        claimed: Boolean(r.claimed),
      })),
    });
  } catch (err) {
    console.error('identities error:', (err as Error).message);
    res.status(500).json({ error: 'Unable to load friend identities.' });
  }
});

// ---------- Authentication ----------

app.post('/api/auth/register', async (req, res) => {
  const limit = checkRateLimit(getClientKey(req, 'register'), 15, 60 * 1000);
  if (!limit.allowed) {
    return res.status(429).json({ error: 'Too many registration attempts. Please wait a moment.' });
  }
  try {
    const settings = await getEventSettings();
    if (!settings.registration_enabled) {
      return res.status(403).json({ error: 'Registration is currently closed by the conductor.' });
    }
    const validation = validateRegistrationInput(req.body || {});
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }
    const passwordHash = await hashPassword(req.body.password);
    const result = await registerUserTransaction({
      name: validation.cleanName,
      email: validation.cleanEmail,
      passwordHash,
    });
    if (result.error) {
      return res.status(result.status || 400).json({ error: result.error });
    }
    const token = generateSessionToken();
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
    await createSession({
      userId: result.user.id,
      tokenHash: hashToken(token),
      expiresAt,
    });
    appendSetCookie(res, buildCookieHeader(SESSION_COOKIE_NAME, token, Math.floor(SESSION_TTL_MS / 1000)));
    return res.status(201).json({
      user: formatUserResponse(result.user),
      message: 'Welcome aboard the Christmas Express!',
    });
  } catch (err) {
    console.error('register error:', (err as Error).message);
    return res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const limit = checkRateLimit(getClientKey(req, 'login'), 20, 60 * 1000);
  if (!limit.allowed) {
    return res.status(429).json({ error: 'Too many login attempts. Please wait a moment.' });
  }
  try {
    const { name, email, password } = req.body || {};
    if (!name || !validateEmail(email) || typeof password !== 'string' || !password) {
      return res.status(400).json({ error: 'Please select your name and enter your email and password.' });
    }
    const user = await findUserForLogin({ name, email: email.trim().toLowerCase() });
    if (!user) {
      return res.status(401).json({ error: 'Name, email, or password did not match a registered passenger.' });
    }
    if (user.is_disabled) {
      return res.status(403).json({ error: 'This passenger pass has been temporarily paused by the admin.' });
    }
    const ok = await verifyPassword(password, user.password_hash);
    if (!ok) {
      return res.status(401).json({ error: 'Name, email, or password did not match a registered passenger.' });
    }
    const token = generateSessionToken();
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
    await createSession({
      userId: user.id,
      tokenHash: hashToken(token),
      expiresAt,
    });
    appendSetCookie(res, buildCookieHeader(SESSION_COOKIE_NAME, token, Math.floor(SESSION_TTL_MS / 1000)));
    return res.json({ user: formatUserResponse(user) });
  } catch (err) {
    console.error('login error:', (err as Error).message);
    return res.status(500).json({ error: 'Login failed. Please try again.' });
  }
});

app.post('/api/auth/logout', async (req, res) => {
  try {
    const token = req.cookies?.[SESSION_COOKIE_NAME];
    if (token) {
      await deleteSessionByTokenHash(hashToken(token));
    }
  } catch (err) {
    console.error('logout error:', (err as Error).message);
  }
  appendSetCookie(res, buildCookieHeader(SESSION_COOKIE_NAME, '', 0));
  res.json({ ok: true });
});

app.get('/api/auth/session', async (req, res) => {
  try {
    const user = await getAuthenticatedUser(req);
    const [settings, stats] = await Promise.all([getEventSettings(), getPublicCountsAndVillage()]);
    const nowIso = new Date().toISOString();
    if (!user) {
      return res.json({
        authenticated: false,
        user: null,
        counts: { sentCount: 0, receivedCount: 0 },
        village: stats.village,
        revealAt: new Date(settings.reveal_at).toISOString(),
        serverNow: nowIso,
        revealed: isRevealUnlocked(settings.reveal_at, nowIso),
        blobConfigured: isBlobConfigured(),
        storageMode: getStorageMode(),
      });
    }
    const counts = await getUserMessageCounts(user.id as string);
    return res.json({
      authenticated: true,
      user: formatUserResponse(user),
      counts,
      village: stats.village,
      revealAt: new Date(settings.reveal_at).toISOString(),
      serverNow: nowIso,
      revealed: isRevealUnlocked(settings.reveal_at, nowIso),
      blobConfigured: isBlobConfigured(),
      storageMode: getStorageMode(),
      isAdmin: isAdminAuthenticated(req),
    });
  } catch (err) {
    console.error('session probe error:', (err as Error).message);
    return res.status(500).json({ error: 'Failed to inspect session.' });
  }
});

app.get('/api/auth/me', requireAuth, async (req, res) => {
  try {
    const user = (req as express.Request & { user: Record<string, unknown> }).user;
    const [counts, settings, stats] = await Promise.all([
      getUserMessageCounts(user.id as string),
      getEventSettings(),
      getPublicCountsAndVillage(),
    ]);
    const nowIso = new Date().toISOString();
    res.json({
      user: formatUserResponse(user),
      counts,
      village: stats.village,
      revealAt: new Date(settings.reveal_at).toISOString(),
      serverNow: nowIso,
      revealed: isRevealUnlocked(settings.reveal_at, nowIso),
      blobConfigured: isBlobConfigured(),
      storageMode: getStorageMode(),
      isAdmin: isAdminAuthenticated(req),
    });
  } catch (err) {
    console.error('me error:', (err as Error).message);
    res.status(500).json({ error: 'Failed to load profile.' });
  }
});

app.post('/api/auth/change-password', requireAuth, async (req, res) => {
  try {
    const user = (req as express.Request & { user: Record<string, unknown> }).user;
    const { currentPassword, newPassword, confirmPassword } = req.body || {};
    if (typeof newPassword !== 'string' || newPassword.length < 8 || newPassword.length > 128) {
      return res.status(400).json({ error: 'New password must be between 8 and 128 characters.' });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ error: 'New passwords do not match.' });
    }
    const existingHash = await getUserPasswordHash(user.id as string);
    const valid = await verifyPassword(currentPassword, existingHash);
    if (!valid) {
      return res.status(400).json({ error: 'Current password is incorrect.' });
    }
    const nextHash = await hashPassword(newPassword);
    await updateUserPasswordHash(user.id as string, nextHash);
    res.json({ ok: true, message: 'Password updated successfully.' });
  } catch (err) {
    console.error('change-password error:', (err as Error).message);
    res.status(500).json({ error: 'Unable to update password.' });
  }
});

// ---------- Recipients & Audio Uploads ----------

app.get('/api/recipients', requireAuth, async (req, res) => {
  try {
    const user = (req as express.Request & { user: Record<string, unknown> }).user;
    const rows = await listRecipients(user.id as string);
    res.json({
      recipients: rows.map((r: Record<string, unknown>) => ({
        id: r.id,
        name: r.name,
        characterKey: r.character_key,
      })),
    });
  } catch (err) {
    console.error('recipients error:', (err as Error).message);
    res.status(500).json({ error: 'Unable to load recipients.' });
  }
});

app.post('/api/uploads/audio/authorize', requireAuth, async (req, res) => {
  try {
    const user = (req as express.Request & { user: Record<string, unknown> }).user;
    const { recipientId, mimeType, sizeBytes, durationSeconds } = req.body || {};

    if (!recipientId || recipientId === user.id) {
      return res.status(400).json({ error: 'Please select a valid friend recipient.' });
    }
    const exists = await userExists(recipientId);
    if (!exists) {
      return res.status(404).json({ error: 'Selected recipient was not found.' });
    }
    const audioCheck = validateAudioConstraints({ mimeType, sizeBytes, durationSeconds });
    if (!audioCheck.valid) {
      return res.status(400).json({ error: audioCheck.error });
    }
    if (!isBlobConfigured()) {
      return res.status(503).json({
        error:
          'Voice recording storage is not connected yet. Set UPSTASH_BLOB_TOKEN on the server to enable private Upstash Blob audio uploads.',
        code: 'blob_unconfigured',
      });
    }
    const signed = await createSignedAudioUpload({
      userId: user.id as string,
      mimeType: audioCheck.normalizedMimeType as string,
      sizeBytes: audioCheck.sizeBytes as number,
    });
    return res.json(signed);
  } catch (err) {
    console.error('audio authorize error:', (err as Error).message);
    return res.status(500).json({ error: 'Unable to authorize voice recording upload.' });
  }
});

// ---------- Wishes & Mailbox Polling ----------

app.post('/api/messages', requireAuth, async (req, res) => {
  const limit = checkRateLimit(getClientKey(req, 'send_wish'), 30, 60 * 1000);
  if (!limit.allowed) {
    return res.status(429).json({ error: 'Slow down there, Rudolph! Wait a few seconds before sending again.' });
  }
  try {
    const user = (req as express.Request & { user: Record<string, unknown> }).user;
    const settings = await getEventSettings();
    if (!settings.event_enabled) {
      return res.status(403).json({ error: 'The Christmas Express is currently paused.' });
    }

    const { recipientId, messageText, audioObjectKey, audioMimeType, audioSizeBytes, audioDurationSeconds } =
      req.body || {};

    // Sender identity always comes from authenticated server session — never spoofable.
    const check = validateWishInput({
      senderId: user.id,
      recipientId,
      messageText,
      audioObjectKey,
    });
    if (!check.valid) {
      return res.status(400).json({ error: check.error });
    }

    let verifiedMime: string | null = null;
    let verifiedSize: number | null = null;
    let verifiedDuration: number | null = null;

    if (check.cleanAudioKey) {
      if (!isBlobConfigured()) {
        return res.status(503).json({ error: 'Audio storage is not configured on the server.' });
      }
      const audioCheck = validateAudioConstraints({
        mimeType: audioMimeType,
        sizeBytes: audioSizeBytes,
        durationSeconds: audioDurationSeconds,
      });
      if (!audioCheck.valid) {
        return res.status(400).json({ error: audioCheck.error });
      }
      const obj = await verifyAudioObject(check.cleanAudioKey);
      verifiedMime = audioCheck.normalizedMimeType || obj.contentType || 'audio/webm';
      verifiedSize = obj.size || audioCheck.sizeBytes || null;
      verifiedDuration = audioDurationSeconds ? Number(Number(audioDurationSeconds).toFixed(2)) : null;
    }

    const result = await createMessageTransaction({
      senderId: user.id,
      recipientId,
      messageText: check.cleanText,
      audioObjectKey: check.cleanAudioKey,
      audioMimeType: verifiedMime,
      audioSizeBytes: verifiedSize,
      audioDurationSeconds: verifiedDuration,
    });
    if (result.error) {
      return res.status(result.status || 400).json({ error: result.error });
    }

    return res.status(201).json({
      messageId: result.messageId,
      createdAt: result.createdAt,
      village: result.village,
      confirmation: 'Your Christmas wish has boarded the Express!',
    });
  } catch (err) {
    console.error('create message error:', (err as Error).message);
    return res.status(500).json({ error: 'Could not deliver your wish. Please try again.' });
  }
});

app.get('/api/messages/summary', requireAuth, async (req, res) => {
  try {
    const user = (req as express.Request & { user: Record<string, unknown> }).user;
    const [counts, stats, settings] = await Promise.all([
      getUserMessageCounts(user.id as string),
      getPublicCountsAndVillage(),
      getEventSettings(),
    ]);
    const nowIso = new Date().toISOString();
    res.json({
      sentCount: counts.sentCount,
      receivedCount: counts.receivedCount,
      totalWishes: stats.totalWishes,
      registeredCount: stats.registeredCount,
      village: stats.village,
      revealAt: new Date(settings.reveal_at).toISOString(),
      serverNow: nowIso,
      revealed: isRevealUnlocked(settings.reveal_at, nowIso),
    });
  } catch (err) {
    console.error('summary error:', (err as Error).message);
    res.status(500).json({ error: 'Unable to refresh mailbox counts.' });
  }
});

app.get('/api/messages/sent', requireAuth, async (req, res) => {
  try {
    const user = (req as express.Request & { user: Record<string, unknown> }).user;
    const rows = await getSentMessages(user.id as string);
    res.json({
      sent: rows.map((r: Record<string, unknown>) => ({
        id: r.id,
        recipientName: r.recipient_name,
        recipientCharacterKey: r.recipient_character_key,
        hasText: Boolean(r.has_text),
        hasAudio: Boolean(r.has_audio),
        createdAt: r.created_at,
      })),
    });
  } catch (err) {
    console.error('sent messages error:', (err as Error).message);
    res.status(500).json({ error: 'Unable to load sent wishes.' });
  }
});

// ---------- Server-Controlled Christmas Reveal & Gifts ----------

app.get('/api/gifts', requireAuth, async (req, res) => {
  try {
    const user = (req as express.Request & { user: Record<string, unknown> }).user;
    const settings = await getEventSettings();
    const nowIso = new Date().toISOString();
    const revealed = isRevealUnlocked(settings.reveal_at, nowIso);
    const rows = await getReceivedGiftsRaw(user.id as string);
    const payload = sanitizeGiftListForResponse(rows, revealed);
    return res.json({
      ...payload,
      revealAt: new Date(settings.reveal_at).toISOString(),
      serverNow: nowIso,
    });
  } catch (err) {
    console.error('gifts error:', (err as Error).message);
    return res.status(500).json({ error: 'Unable to load your presents.' });
  }
});

app.get('/api/gifts/:messageId/audio', requireAuth, async (req, res) => {
  try {
    const user = (req as express.Request & { user: Record<string, unknown> }).user;
    const settings = await getEventSettings();
    if (!isRevealUnlocked(settings.reveal_at, new Date())) {
      return res.status(403).json({ error: 'Voice wishes remain sealed until Christmas Midnight IST.' });
    }
    const msg = await getMessageForRecipient(req.params.messageId, user.id as string);
    if (!msg || !msg.audio_object_key) {
      return res.status(404).json({ error: 'Voice recording not found for this gift.' });
    }
    if (!isBlobConfigured()) {
      return res.status(503).json({ error: 'Audio storage token is not configured on the server.' });
    }
    const signed = await createSignedAudioReadUrl(msg.audio_object_key);
    return res.json({
      url: signed.url,
      expiresAt: signed.expiresAt,
      mimeType: msg.audio_mime_type || 'audio/webm',
    });
  } catch (err) {
    console.error('gift audio error:', (err as Error).message);
    return res.status(500).json({ error: 'Unable to generate secure playback link.' });
  }
});

app.post('/api/gifts/:messageId/react', requireAuth, async (req, res) => {
  try {
    const user = (req as express.Request & { user: Record<string, unknown> }).user;
    const settings = await getEventSettings();
    if (!isRevealUnlocked(settings.reveal_at, new Date())) {
      return res.status(403).json({ error: 'Reactions unlock after the reveal.' });
    }
    const { emoji } = req.body || {};
    if (!REACTION_EMOJIS.includes(emoji)) {
      return res.status(400).json({ error: 'Please pick a valid festive reaction.' });
    }
    const msg = await getMessageForRecipient(req.params.messageId, user.id as string);
    if (!msg) {
      return res.status(404).json({ error: 'Gift not found.' });
    }
    await upsertReaction({ messageId: msg.id, userId: user.id as string, emoji });
    res.json({ ok: true, emoji });
  } catch (err) {
    console.error('react error:', (err as Error).message);
    res.status(500).json({ error: 'Could not save reaction.' });
  }
});

// ---------- Memory Wall (Post-Reveal Only) ----------

app.get('/api/memories', requireAuth, async (_req, res) => {
  try {
    const settings = await getEventSettings();
    const nowIso = new Date().toISOString();
    if (!isRevealUnlocked(settings.reveal_at, nowIso)) {
      return res.json({ locked: true, revealAt: new Date(settings.reveal_at).toISOString(), memories: [] });
    }
    const rows = await listSharedMemories();
    res.json({
      locked: false,
      memories: rows.map((r: Record<string, unknown>) => ({
        id: r.id,
        caption: r.caption,
        messageText: r.message_text,
        senderName: r.sender_name,
        senderCharacterKey: r.sender_character_key,
        recipientName: r.recipient_name,
        recipientCharacterKey: r.recipient_character_key,
        createdAt: r.created_at,
      })),
    });
  } catch (err) {
    console.error('memories error:', (err as Error).message);
    res.status(500).json({ error: 'Unable to load Memory Wall.' });
  }
});

app.post('/api/memories/share', requireAuth, async (req, res) => {
  try {
    const user = (req as express.Request & { user: Record<string, unknown> }).user;
    const settings = await getEventSettings();
    if (!isRevealUnlocked(settings.reveal_at, new Date())) {
      return res.status(403).json({ error: 'Memory Wall unlocks after Christmas Midnight IST.' });
    }
    const { messageId, caption, senderConsent } = req.body || {};
    if (!senderConsent) {
      return res.status(400).json({ error: 'Please confirm sender consent before sharing to the Memory Wall.' });
    }
    const msg = await getMessageForRecipient(messageId, user.id as string);
    if (!msg) {
      return res.status(404).json({ error: 'Revealed gift not found.' });
    }
    const cleanCaption = typeof caption === 'string' ? caption.trim().slice(0, 220) : null;
    await shareMemory({ messageId: msg.id, userId: user.id as string, caption: cleanCaption, senderConsent: true });
    res.status(201).json({ ok: true });
  } catch (err) {
    console.error('share memory error:', (err as Error).message);
    res.status(500).json({ error: 'Unable to share memory.' });
  }
});

// ---------- Christmas & Marvel Quiz ----------

app.get('/api/quiz/leaderboard', requireAuth, async (_req, res) => {
  try {
    const rows = await getQuizLeaderboard();
    res.json({
      leaderboard: rows.map((r: Record<string, unknown>) => ({
        name: r.name,
        characterKey: r.character_key,
        bestScore: r.best_score,
        totalQuestions: r.total_questions,
        attempts: r.attempts,
      })),
    });
  } catch (err) {
    console.error('leaderboard error:', (err as Error).message);
    res.status(500).json({ error: 'Unable to load leaderboard.' });
  }
});

app.post('/api/quiz/submit', requireAuth, async (req, res) => {
  try {
    const user = (req as express.Request & { user: Record<string, unknown> }).user;
    const graded = gradeQuizSubmission(req.body?.answers, QUIZ_QUESTIONS);
    await saveQuizScore({
      userId: user.id as string,
      score: graded.score,
      totalQuestions: graded.totalQuestions,
    });
    const leaderboard = await getQuizLeaderboard();
    res.json({
      ...graded,
      leaderboard: leaderboard.map((r: Record<string, unknown>) => ({
        name: r.name,
        characterKey: r.character_key,
        bestScore: r.best_score,
        totalQuestions: r.total_questions,
        attempts: r.attempts,
      })),
    });
  } catch (err) {
    console.error('quiz submit error:', (err as Error).message);
    res.status(500).json({ error: 'Unable to submit quiz answers.' });
  }
});

// ---------- Protected Admin Dashboard ----------

async function getAdminAuthState() {
  const envPasscode = process.env.ADMIN_PASSCODE?.trim() || '';
  if (envPasscode) {
    return { isConfigured: true, source: 'env' as const, envPasscode, hash: null };
  }
  const cfg = await getAdminConfigHash();
  if (cfg?.password_hash) {
    return { isConfigured: true, source: 'claimed' as const, envPasscode: '', hash: cfg.password_hash };
  }
  return { isConfigured: false, source: 'unconfigured' as const, envPasscode: '', hash: null };
}

app.get('/api/admin/status', async (req, res) => {
  try {
    const state = await getAdminAuthState();
    res.json({
      isConfigured: state.isConfigured,
      source: state.source,
      isAuthenticated: isAdminAuthenticated(req),
      storageMode: getStorageMode(),
      blobConfigured: isBlobConfigured(),
    });
  } catch (err) {
    console.error('admin status error:', (err as Error).message);
    res.status(500).json({ error: 'Unable to load admin status.' });
  }
});

app.post('/api/admin/setup', async (req, res) => {
  try {
    const state = await getAdminAuthState();
    if (state.isConfigured) {
      return res.status(409).json({ error: 'Admin password is already configured.' });
    }
    const { passcode, confirmPasscode } = req.body || {};
    if (typeof passcode !== 'string' || passcode.length < 8 || passcode.length > 128) {
      return res.status(400).json({ error: 'Admin passcode must be at least 8 characters.' });
    }
    if (passcode !== confirmPasscode) {
      return res.status(400).json({ error: 'Passcodes do not match.' });
    }
    const hash = await hashPassword(passcode);
    const claimed = await claimAdminPasswordHash(hash);
    if (!claimed) {
      return res.status(409).json({ error: 'Admin passcode was already claimed.' });
    }
    appendSetCookie(
      res,
      buildCookieHeader(ADMIN_COOKIE_NAME, signAdminCookieValue(), Math.floor(ADMIN_TTL_MS / 1000))
    );
    res.status(201).json({ ok: true, message: 'Admin access initialized.' });
  } catch (err) {
    console.error('admin setup error:', (err as Error).message);
    res.status(500).json({ error: 'Could not complete admin setup.' });
  }
});

app.post('/api/admin/login', async (req, res) => {
  const limit = checkRateLimit(getClientKey(req, 'admin_login'), 10, 60 * 1000);
  if (!limit.allowed) {
    return res.status(429).json({ error: 'Too many admin login attempts.' });
  }
  try {
    const state = await getAdminAuthState();
    if (!state.isConfigured) {
      return res.status(400).json({ error: 'Admin access has not been initialized yet.' });
    }
    const { passcode } = req.body || {};
    if (typeof passcode !== 'string' || !passcode) {
      return res.status(400).json({ error: 'Please enter the admin passcode.' });
    }
    const valid =
      state.source === 'env'
        ? timingSafeEqualStrings(passcode, state.envPasscode)
        : await verifyPassword(passcode, state.hash);
    if (!valid) {
      return res.status(401).json({ error: 'Incorrect admin passcode.' });
    }
    appendSetCookie(
      res,
      buildCookieHeader(ADMIN_COOKIE_NAME, signAdminCookieValue(), Math.floor(ADMIN_TTL_MS / 1000))
    );
    res.json({ ok: true });
  } catch (err) {
    console.error('admin login error:', (err as Error).message);
    res.status(500).json({ error: 'Admin login failed.' });
  }
});

app.post('/api/admin/logout', (_req, res) => {
  appendSetCookie(res, buildCookieHeader(ADMIN_COOKIE_NAME, '', 0));
  res.json({ ok: true });
});

app.get('/api/admin/overview', requireAdmin, async (_req, res) => {
  try {
    const [settings, participants, stats] = await Promise.all([
      getEventSettings(),
      getAdminParticipants(),
      getPublicCountsAndVillage(),
    ]);
    const nowIso = new Date().toISOString();
    res.json({
      eventSettings: {
        eventName: settings.event_name,
        revealAt: new Date(settings.reveal_at).toISOString(),
        registrationEnabled: Boolean(settings.registration_enabled),
        eventEnabled: Boolean(settings.event_enabled),
        updatedAt: settings.updated_at,
      },
      serverNow: nowIso,
      revealed: isRevealUnlocked(settings.reveal_at, nowIso),
      storageMode: getStorageMode(),
      blobConfigured: isBlobConfigured(),
      totals: {
        registeredCount: stats.registeredCount,
        totalSeats: stats.totalSeats,
        totalWishes: stats.totalWishes,
      },
      village: stats.village,
      participants: participants.map((p: Record<string, unknown>) => ({
        identityId: p.identity_id,
        name: p.name,
        characterKey: p.character_key,
        userId: p.user_id,
        email: p.email,
        claimed: Boolean(p.user_id),
        isDisabled: Boolean(p.is_disabled),
        registeredAt: p.registered_at,
        sentCount: p.sent_count,
        receivedCount: p.received_count,
      })),
    });
  } catch (err) {
    console.error('admin overview error:', (err as Error).message);
    res.status(500).json({ error: 'Unable to load admin overview.' });
  }
});

app.patch('/api/admin/settings', requireAdmin, async (req, res) => {
  try {
    const { eventName, revealAt, registrationEnabled, eventEnabled } = req.body || {};
    const updated = await updateEventSettings({ eventName, revealAt, registrationEnabled, eventEnabled });
    const nowIso = new Date().toISOString();
    res.json({
      eventSettings: {
        eventName: updated.event_name,
        revealAt: new Date(updated.reveal_at).toISOString(),
        registrationEnabled: Boolean(updated.registration_enabled),
        eventEnabled: Boolean(updated.event_enabled),
        updatedAt: updated.updated_at,
      },
      revealed: isRevealUnlocked(updated.reveal_at, nowIso),
      serverNow: nowIso,
    });
  } catch (err) {
    console.error('admin settings error:', (err as Error).message);
    res.status(500).json({ error: 'Unable to update event settings.' });
  }
});

app.patch('/api/admin/users/:userId', requireAdmin, async (req, res) => {
  try {
    const updated = await setUserDisabledStatus(req.params.userId, Boolean(req.body?.isDisabled));
    if (!updated) {
      return res.status(404).json({ error: 'Participant not found.' });
    }
    res.json({ ok: true, id: updated.id, isDisabled: Boolean(updated.is_disabled) });
  } catch (err) {
    console.error('admin user toggle error:', (err as Error).message);
    res.status(500).json({ error: 'Unable to update participant status.' });
  }
});

// Unknown API routes return JSON 404
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// ---------- Vite Middleware (Dev) or Static Assets (Prod) ----------

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Christmas Express server listening on http://localhost:${PORT} (storage=${getStorageMode()}, blob=${isBlobConfigured() ? 'configured' : 'unconfigured'})`);
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
