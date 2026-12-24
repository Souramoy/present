import crypto from 'crypto';
import pg from 'pg';
import { PREDEFINED_FRIENDS } from '../src/config/friends.js';
import { DEFAULT_REVEAL_AT_ISO } from '../src/config/event.js';
import { computeVillageProgress } from './rules.js';

const { Pool } = pg;

let pool = null;
let neonInitialized = false;

export function hasDatabaseUrl() {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

export function getStorageMode() {
  return hasDatabaseUrl() ? 'neon' : 'preview-memory';
}

function getPool() {
  if (!hasDatabaseUrl()) return null;
  if (!pool) {
    const connStr = process.env.DATABASE_URL.trim();
    pool = new Pool({
      connectionString: connStr,
      max: 8,
      idleTimeoutMillis: 20000,
      connectionTimeoutMillis: 10000,
      ssl: connStr.includes('localhost') ? undefined : { rejectUnauthorized: true },
    });
  }
  return pool;
}

export async function ensureDatabaseReady() {
  if (!hasDatabaseUrl() || neonInitialized) return;
  const p = getPool();
  const client = await p.connect();
  try {
    await client.query(`
      ALTER TABLE messages
        ADD COLUMN IF NOT EXISTS audio_mime_type VARCHAR(120),
        ADD COLUMN IF NOT EXISTS audio_size_bytes INTEGER,
        ADD COLUMN IF NOT EXISTS audio_duration_seconds NUMERIC(6,2)
    `);
    await client.query(`
      ALTER TABLE users
        ADD COLUMN IF NOT EXISTS is_disabled BOOLEAN NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS is_admin BOOLEAN NOT NULL DEFAULT false
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS app_sessions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        token_hash TEXT UNIQUE NOT NULL,
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires_at TIMESTAMPTZ NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS message_reactions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        emoji VARCHAR(16) NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        UNIQUE (message_id, user_id)
      )
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS quiz_scores (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        score INTEGER NOT NULL CHECK (score >= 0 AND score <= 100),
        total_questions INTEGER NOT NULL CHECK (total_questions > 0),
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS shared_memories (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        message_id UUID UNIQUE NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
        shared_by_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        sender_consent BOOLEAN NOT NULL DEFAULT true,
        recipient_consent BOOLEAN NOT NULL DEFAULT false,
        caption TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS admin_config (
        id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
        password_hash TEXT,
        claimed_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
        claimed_at TIMESTAMPTZ,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await client.query(`INSERT INTO admin_config (id) VALUES (1) ON CONFLICT (id) DO NOTHING`);
    await client.query(`
      CREATE TABLE IF NOT EXISTS village_state (
        id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
        total_wishes INTEGER NOT NULL DEFAULT 0,
        houses_unlocked INTEGER NOT NULL DEFAULT 2,
        trees_unlocked INTEGER NOT NULL DEFAULT 3,
        lamps_unlocked INTEGER NOT NULL DEFAULT 2,
        snowmen_unlocked INTEGER NOT NULL DEFAULT 1,
        gifts_placed INTEGER NOT NULL DEFAULT 0,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);
    await client.query(`INSERT INTO village_state (id) VALUES (1) ON CONFLICT (id) DO NOTHING`);
    neonInitialized = true;
  } finally {
    client.release();
  }
}

// ---------- In-memory runtime fallback strictly when DATABASE_URL is not configured ----------
const mem = {
  eventSettings: {
    id: 1,
    event_name: 'Christmas Express',
    reveal_at: DEFAULT_REVEAL_AT_ISO,
    registration_enabled: true,
    event_enabled: true,
    updated_at: new Date().toISOString(),
  },
  identities: PREDEFINED_FRIENDS.map((f) => ({
    id: crypto.randomUUID(),
    name: f.name,
    character_key: f.characterKey,
    created_at: new Date().toISOString(),
  })),
  users: [], // { id, friend_identity_id, email, password_hash, is_disabled, is_admin, created_at, updated_at }
  sessions: [], // { id, token_hash, user_id, expires_at, created_at }
  messages: [], // { id, sender_id, recipient_id, message_text, audio_object_key, audio_mime_type, audio_size_bytes, audio_duration_seconds, created_at }
  reactions: [], // { id, message_id, user_id, emoji, created_at }
  quizScores: [], // { id, user_id, score, total_questions, created_at }
  memories: [], // { id, message_id, shared_by_user_id, sender_consent, recipient_consent, caption, created_at }
  adminConfig: { password_hash: null, claimed_at: null },
};

// ---------- Unified Data Access Layer ----------

export async function getEventSettings() {
  if (hasDatabaseUrl()) {
    await ensureDatabaseReady();
    const res = await getPool().query('SELECT id, event_name, reveal_at, registration_enabled, event_enabled, updated_at FROM event_settings WHERE id = 1');
    return res.rows[0] || mem.eventSettings;
  }
  return mem.eventSettings;
}

export async function updateEventSettings({ eventName, revealAt, registrationEnabled, eventEnabled }) {
  if (hasDatabaseUrl()) {
    await ensureDatabaseReady();
    const current = await getEventSettings();
    const nextName = typeof eventName === 'string' && eventName.trim() ? eventName.trim().slice(0, 80) : current.event_name;
    const nextReveal = revealAt && !Number.isNaN(Date.parse(revealAt)) ? new Date(revealAt).toISOString() : current.reveal_at;
    const nextReg = typeof registrationEnabled === 'boolean' ? registrationEnabled : current.registration_enabled;
    const nextEnabled = typeof eventEnabled === 'boolean' ? eventEnabled : current.event_enabled;
    const res = await getPool().query(
      `UPDATE event_settings
       SET event_name = $1, reveal_at = $2, registration_enabled = $3, event_enabled = $4, updated_at = now()
       WHERE id = 1
       RETURNING id, event_name, reveal_at, registration_enabled, event_enabled, updated_at`,
      [nextName, nextReveal, nextReg, nextEnabled]
    );
    return res.rows[0];
  }
  if (typeof eventName === 'string' && eventName.trim()) mem.eventSettings.event_name = eventName.trim().slice(0, 80);
  if (revealAt && !Number.isNaN(Date.parse(revealAt))) mem.eventSettings.reveal_at = new Date(revealAt).toISOString();
  if (typeof registrationEnabled === 'boolean') mem.eventSettings.registration_enabled = registrationEnabled;
  if (typeof eventEnabled === 'boolean') mem.eventSettings.event_enabled = eventEnabled;
  mem.eventSettings.updated_at = new Date().toISOString();
  return mem.eventSettings;
}

export async function listFriendIdentities() {
  if (hasDatabaseUrl()) {
    await ensureDatabaseReady();
    const res = await getPool().query(`
      SELECT fi.id, fi.name, fi.character_key, (u.id IS NOT NULL) AS claimed
      FROM friend_identities fi
      LEFT JOIN users u ON u.friend_identity_id = fi.id
      ORDER BY fi.name ASC
    `);
    return res.rows;
  }
  return mem.identities
    .map((fi) => ({
      id: fi.id,
      name: fi.name,
      character_key: fi.character_key,
      claimed: mem.users.some((u) => u.friend_identity_id === fi.id),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function registerUserTransaction({ name, email, passwordHash }) {
  if (hasDatabaseUrl()) {
    await ensureDatabaseReady();
    const client = await getPool().connect();
    try {
      await client.query('BEGIN');
      const fiRes = await client.query('SELECT id, name, character_key FROM friend_identities WHERE name = $1 FOR UPDATE', [name]);
      if (fiRes.rows.length === 0) {
        await client.query('ROLLBACK');
        return { error: 'Unknown friend identity.', status: 400 };
      }
      const identity = fiRes.rows[0];
      const existingIdentity = await client.query('SELECT id FROM users WHERE friend_identity_id = $1', [identity.id]);
      if (existingIdentity.rows.length > 0) {
        await client.query('ROLLBACK');
        return { error: 'That friend identity has already been claimed.', status: 409 };
      }
      const existingEmail = await client.query('SELECT id FROM users WHERE LOWER(email) = LOWER($1)', [email]);
      if (existingEmail.rows.length > 0) {
        await client.query('ROLLBACK');
        return { error: 'That email address is already registered.', status: 409 };
      }
      const insertRes = await client.query(
        `INSERT INTO users (friend_identity_id, email, password_hash)
         VALUES ($1, $2, $3)
         RETURNING id, friend_identity_id, email, is_disabled, is_admin, created_at`,
        [identity.id, email.toLowerCase(), passwordHash]
      );
      await client.query('COMMIT');
      return {
        user: {
          ...insertRes.rows[0],
          name: identity.name,
          character_key: identity.character_key,
        },
      };
    } catch (err) {
      await client.query('ROLLBACK');
      if (err.code === '23505') {
        return { error: 'That identity or email address is already registered.', status: 409 };
      }
      throw err;
    } finally {
      client.release();
    }
  }

  const identity = mem.identities.find((fi) => fi.name === name);
  if (!identity) return { error: 'Unknown friend identity.', status: 400 };
  if (mem.users.some((u) => u.friend_identity_id === identity.id)) {
    return { error: 'That friend identity has already been claimed.', status: 409 };
  }
  if (mem.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
    return { error: 'That email address is already registered.', status: 409 };
  }
  const user = {
    id: crypto.randomUUID(),
    friend_identity_id: identity.id,
    email: email.toLowerCase(),
    password_hash: passwordHash,
    is_disabled: false,
    is_admin: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  mem.users.push(user);
  return {
    user: {
      id: user.id,
      friend_identity_id: user.friend_identity_id,
      email: user.email,
      is_disabled: false,
      is_admin: false,
      created_at: user.created_at,
      name: identity.name,
      character_key: identity.character_key,
    },
  };
}

export async function findUserForLogin({ name, email }) {
  if (hasDatabaseUrl()) {
    await ensureDatabaseReady();
    const res = await getPool().query(
      `SELECT u.id, u.friend_identity_id, u.email, u.password_hash, u.is_disabled, u.is_admin, u.created_at,
              fi.name, fi.character_key
       FROM users u
       JOIN friend_identities fi ON fi.id = u.friend_identity_id
       WHERE fi.name = $1 AND LOWER(u.email) = LOWER($2)`,
      [name, email]
    );
    return res.rows[0] || null;
  }
  const identity = mem.identities.find((fi) => fi.name === name);
  if (!identity) return null;
  const user = mem.users.find(
    (u) => u.friend_identity_id === identity.id && u.email.toLowerCase() === email.toLowerCase()
  );
  if (!user) return null;
  return { ...user, name: identity.name, character_key: identity.character_key };
}

export async function createSession({ userId, tokenHash, expiresAt }) {
  if (hasDatabaseUrl()) {
    await ensureDatabaseReady();
    await getPool().query(
      `INSERT INTO app_sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)`,
      [tokenHash, userId, expiresAt]
    );
    return;
  }
  mem.sessions.push({
    id: crypto.randomUUID(),
    token_hash: tokenHash,
    user_id: userId,
    expires_at: expiresAt instanceof Date ? expiresAt.toISOString() : expiresAt,
    created_at: new Date().toISOString(),
  });
}

export async function getUserBySessionTokenHash(tokenHash) {
  if (hasDatabaseUrl()) {
    await ensureDatabaseReady();
    const res = await getPool().query(
      `SELECT u.id, u.friend_identity_id, u.email, u.is_disabled, u.is_admin, u.created_at,
              fi.name, fi.character_key
       FROM app_sessions s
       JOIN users u ON u.id = s.user_id
       JOIN friend_identities fi ON fi.id = u.friend_identity_id
       WHERE s.token_hash = $1 AND s.expires_at > now()`,
      [tokenHash]
    );
    return res.rows[0] || null;
  }
  const nowMs = Date.now();
  const session = mem.sessions.find((s) => s.token_hash === tokenHash && Date.parse(s.expires_at) > nowMs);
  if (!session) return null;
  const user = mem.users.find((u) => u.id === session.user_id);
  if (!user) return null;
  const identity = mem.identities.find((fi) => fi.id === user.friend_identity_id);
  return {
    id: user.id,
    friend_identity_id: user.friend_identity_id,
    email: user.email,
    is_disabled: user.is_disabled,
    is_admin: user.is_admin,
    created_at: user.created_at,
    name: identity?.name || '',
    character_key: identity?.character_key || 'iron-man',
  };
}

export async function deleteSessionByTokenHash(tokenHash) {
  if (hasDatabaseUrl()) {
    await ensureDatabaseReady();
    await getPool().query('DELETE FROM app_sessions WHERE token_hash = $1', [tokenHash]);
    return;
  }
  mem.sessions = mem.sessions.filter((s) => s.token_hash !== tokenHash);
}

export async function getUserPasswordHash(userId) {
  if (hasDatabaseUrl()) {
    await ensureDatabaseReady();
    const res = await getPool().query('SELECT password_hash FROM users WHERE id = $1', [userId]);
    return res.rows[0]?.password_hash || null;
  }
  return mem.users.find((u) => u.id === userId)?.password_hash || null;
}

export async function updateUserPasswordHash(userId, newHash) {
  if (hasDatabaseUrl()) {
    await ensureDatabaseReady();
    await getPool().query('UPDATE users SET password_hash = $1, updated_at = now() WHERE id = $2', [newHash, userId]);
    return;
  }
  const u = mem.users.find((item) => item.id === userId);
  if (u) {
    u.password_hash = newHash;
    u.updated_at = new Date().toISOString();
  }
}

export async function listRecipients(excludeUserId) {
  if (hasDatabaseUrl()) {
    await ensureDatabaseReady();
    const res = await getPool().query(
      `SELECT u.id, fi.name, fi.character_key
       FROM users u
       JOIN friend_identities fi ON fi.id = u.friend_identity_id
       WHERE u.id <> $1 AND u.is_disabled = false
       ORDER BY fi.name ASC`,
      [excludeUserId]
    );
    return res.rows;
  }
  return mem.users
    .filter((u) => u.id !== excludeUserId && !u.is_disabled)
    .map((u) => {
      const fi = mem.identities.find((x) => x.id === u.friend_identity_id);
      return { id: u.id, name: fi?.name || '', character_key: fi?.character_key || 'iron-man' };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function userExists(userId) {
  if (hasDatabaseUrl()) {
    await ensureDatabaseReady();
    const res = await getPool().query('SELECT id FROM users WHERE id = $1 AND is_disabled = false', [userId]);
    return res.rows.length > 0;
  }
  return mem.users.some((u) => u.id === userId && !u.is_disabled);
}

export async function createMessageTransaction({
  senderId,
  recipientId,
  messageText,
  audioObjectKey,
  audioMimeType,
  audioSizeBytes,
  audioDurationSeconds,
}) {
  if (hasDatabaseUrl()) {
    await ensureDatabaseReady();
    const client = await getPool().connect();
    try {
      await client.query('BEGIN');
      const recCheck = await client.query('SELECT id FROM users WHERE id = $1 AND is_disabled = false', [recipientId]);
      if (recCheck.rows.length === 0) {
        await client.query('ROLLBACK');
        return { error: 'Selected recipient is not available.', status: 404 };
      }
      const insertRes = await client.query(
        `INSERT INTO messages (sender_id, recipient_id, message_text, audio_object_key, audio_mime_type, audio_size_bytes, audio_duration_seconds)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id, created_at`,
        [
          senderId,
          recipientId,
          messageText || null,
          audioObjectKey || null,
          audioMimeType || null,
          audioSizeBytes || null,
          audioDurationSeconds || null,
        ]
      );
      const countRes = await client.query('SELECT COUNT(*)::int AS total FROM messages');
      const total = countRes.rows[0].total;
      const village = computeVillageProgress(total);
      await client.query(
        `UPDATE village_state
         SET total_wishes = $1, houses_unlocked = $2, trees_unlocked = $3,
             lamps_unlocked = $4, snowmen_unlocked = $5, gifts_placed = $6, updated_at = now()
         WHERE id = 1`,
        [
          village.totalWishes,
          village.housesUnlocked,
          village.treesUnlocked,
          village.lampsUnlocked,
          village.snowmenUnlocked,
          village.giftsPlaced,
        ]
      );
      await client.query('COMMIT');
      return { messageId: insertRes.rows[0].id, createdAt: insertRes.rows[0].created_at, village };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  if (!mem.users.some((u) => u.id === recipientId && !u.is_disabled)) {
    return { error: 'Selected recipient is not available.', status: 404 };
  }
  const msg = {
    id: crypto.randomUUID(),
    sender_id: senderId,
    recipient_id: recipientId,
    message_text: messageText || null,
    audio_object_key: audioObjectKey || null,
    audio_mime_type: audioMimeType || null,
    audio_size_bytes: audioSizeBytes || null,
    audio_duration_seconds: audioDurationSeconds || null,
    created_at: new Date().toISOString(),
  };
  mem.messages.push(msg);
  return { messageId: msg.id, createdAt: msg.created_at, village: computeVillageProgress(mem.messages.length) };
}

export async function getPublicCountsAndVillage() {
  if (hasDatabaseUrl()) {
    await ensureDatabaseReady();
    const [uRes, mRes] = await Promise.all([
      getPool().query('SELECT COUNT(*)::int AS c FROM users'),
      getPool().query('SELECT COUNT(*)::int AS c FROM messages'),
    ]);
    const totalWishes = mRes.rows[0].c;
    return {
      registeredCount: uRes.rows[0].c,
      totalWishes,
      totalSeats: 10,
      village: computeVillageProgress(totalWishes),
    };
  }
  return {
    registeredCount: mem.users.length,
    totalWishes: mem.messages.length,
    totalSeats: 10,
    village: computeVillageProgress(mem.messages.length),
  };
}

export async function getUserMessageCounts(userId) {
  if (hasDatabaseUrl()) {
    await ensureDatabaseReady();
    const [sentRes, recvRes] = await Promise.all([
      getPool().query('SELECT COUNT(*)::int AS c FROM messages WHERE sender_id = $1', [userId]),
      getPool().query('SELECT COUNT(*)::int AS c FROM messages WHERE recipient_id = $1', [userId]),
    ]);
    return { sentCount: sentRes.rows[0].c, receivedCount: recvRes.rows[0].c };
  }
  return {
    sentCount: mem.messages.filter((m) => m.sender_id === userId).length,
    receivedCount: mem.messages.filter((m) => m.recipient_id === userId).length,
  };
}

export async function getSentMessages(userId) {
  if (hasDatabaseUrl()) {
    await ensureDatabaseReady();
    const res = await getPool().query(
      `SELECT m.id, fi.name AS recipient_name, fi.character_key AS recipient_character_key,
              (m.message_text IS NOT NULL AND m.message_text <> '') AS has_text,
              (m.audio_object_key IS NOT NULL) AS has_audio,
              m.created_at
       FROM messages m
       JOIN users u ON u.id = m.recipient_id
       JOIN friend_identities fi ON fi.id = u.friend_identity_id
       WHERE m.sender_id = $1
       ORDER BY m.created_at DESC`,
      [userId]
    );
    return res.rows;
  }
  return mem.messages
    .filter((m) => m.sender_id === userId)
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
    .map((m) => {
      const rUser = mem.users.find((u) => u.id === m.recipient_id);
      const fi = mem.identities.find((x) => x.id === rUser?.friend_identity_id);
      return {
        id: m.id,
        recipient_name: fi?.name || 'Friend',
        recipient_character_key: fi?.character_key || 'iron-man',
        has_text: Boolean(m.message_text),
        has_audio: Boolean(m.audio_object_key),
        created_at: m.created_at,
      };
    });
}

export async function getReceivedGiftsRaw(userId) {
  if (hasDatabaseUrl()) {
    await ensureDatabaseReady();
    const res = await getPool().query(
      `SELECT m.id, m.message_text, m.audio_object_key, m.audio_mime_type, m.audio_duration_seconds, m.created_at,
              fi.name AS sender_name, fi.character_key AS sender_character_key,
              (sm.id IS NOT NULL) AS shared_to_wall,
              COALESCE(
                (SELECT json_agg(json_build_object('emoji', mr.emoji, 'userId', mr.user_id))
                 FROM message_reactions mr WHERE mr.message_id = m.id),
                '[]'::json
              ) AS reactions
       FROM messages m
       JOIN users u ON u.id = m.sender_id
       JOIN friend_identities fi ON fi.id = u.friend_identity_id
       LEFT JOIN shared_memories sm ON sm.message_id = m.id
       WHERE m.recipient_id = $1
       ORDER BY m.created_at ASC`,
      [userId]
    );
    return res.rows;
  }
  return mem.messages
    .filter((m) => m.recipient_id === userId)
    .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))
    .map((m) => {
      const sUser = mem.users.find((u) => u.id === m.sender_id);
      const fi = mem.identities.find((x) => x.id === sUser?.friend_identity_id);
      const reactions = mem.reactions
        .filter((r) => r.message_id === m.id)
        .map((r) => ({ emoji: r.emoji, userId: r.user_id }));
      return {
        id: m.id,
        message_text: m.message_text,
        audio_object_key: m.audio_object_key,
        audio_mime_type: m.audio_mime_type,
        audio_duration_seconds: m.audio_duration_seconds,
        created_at: m.created_at,
        sender_name: fi?.name || 'Secret Friend',
        sender_character_key: fi?.character_key || 'iron-man',
        shared_to_wall: mem.memories.some((sm) => sm.message_id === m.id),
        reactions,
      };
    });
}

export async function getMessageForRecipient(messageId, recipientId) {
  if (hasDatabaseUrl()) {
    await ensureDatabaseReady();
    const res = await getPool().query(
      'SELECT id, sender_id, recipient_id, message_text, audio_object_key, audio_mime_type FROM messages WHERE id = $1 AND recipient_id = $2',
      [messageId, recipientId]
    );
    return res.rows[0] || null;
  }
  return mem.messages.find((m) => m.id === messageId && m.recipient_id === recipientId) || null;
}

export async function upsertReaction({ messageId, userId, emoji }) {
  if (hasDatabaseUrl()) {
    await ensureDatabaseReady();
    await getPool().query(
      `INSERT INTO message_reactions (message_id, user_id, emoji)
       VALUES ($1, $2, $3)
       ON CONFLICT (message_id, user_id) DO UPDATE SET emoji = EXCLUDED.emoji, created_at = now()`,
      [messageId, userId, emoji]
    );
    return;
  }
  const existing = mem.reactions.find((r) => r.message_id === messageId && r.user_id === userId);
  if (existing) existing.emoji = emoji;
  else mem.reactions.push({ id: crypto.randomUUID(), message_id: messageId, user_id: userId, emoji, created_at: new Date().toISOString() });
}

export async function saveQuizScore({ userId, score, totalQuestions }) {
  if (hasDatabaseUrl()) {
    await ensureDatabaseReady();
    await getPool().query(
      'INSERT INTO quiz_scores (user_id, score, total_questions) VALUES ($1, $2, $3)',
      [userId, score, totalQuestions]
    );
    return;
  }
  mem.quizScores.push({
    id: crypto.randomUUID(),
    user_id: userId,
    score,
    total_questions: totalQuestions,
    created_at: new Date().toISOString(),
  });
}

export async function getQuizLeaderboard() {
  if (hasDatabaseUrl()) {
    await ensureDatabaseReady();
    const res = await getPool().query(`
      SELECT fi.name, fi.character_key,
             MAX(q.score)::int AS best_score,
             MAX(q.total_questions)::int AS total_questions,
             COUNT(q.id)::int AS attempts
      FROM quiz_scores q
      JOIN users u ON u.id = q.user_id
      JOIN friend_identities fi ON fi.id = u.friend_identity_id
      GROUP BY fi.name, fi.character_key
      ORDER BY best_score DESC, attempts ASC, fi.name ASC
      LIMIT 10
    `);
    return res.rows;
  }
  const grouped = new Map();
  for (const s of mem.quizScores) {
    const u = mem.users.find((x) => x.id === s.user_id);
    const fi = mem.identities.find((x) => x.id === u?.friend_identity_id);
    if (!fi) continue;
    const prev = grouped.get(fi.name) || { name: fi.name, character_key: fi.character_key, best_score: 0, total_questions: s.total_questions, attempts: 0 };
    prev.best_score = Math.max(prev.best_score, s.score);
    prev.attempts += 1;
    grouped.set(fi.name, prev);
  }
  return Array.from(grouped.values()).sort((a, b) => b.best_score - a.best_score || a.attempts - b.attempts);
}

export async function shareMemory({ messageId, userId, caption, senderConsent }) {
  if (hasDatabaseUrl()) {
    await ensureDatabaseReady();
    const res = await getPool().query(
      `INSERT INTO shared_memories (message_id, shared_by_user_id, sender_consent, recipient_consent, caption)
       VALUES ($1, $2, $3, true, $4)
       ON CONFLICT (message_id) DO UPDATE SET caption = EXCLUDED.caption, sender_consent = EXCLUDED.sender_consent
       RETURNING id`,
      [messageId, userId, Boolean(senderConsent), caption || null]
    );
    return res.rows[0];
  }
  const existing = mem.memories.find((m) => m.message_id === messageId);
  if (existing) {
    existing.caption = caption || null;
    existing.sender_consent = Boolean(senderConsent);
    return { id: existing.id };
  }
  const item = {
    id: crypto.randomUUID(),
    message_id: messageId,
    shared_by_user_id: userId,
    sender_consent: Boolean(senderConsent),
    recipient_consent: true,
    caption: caption || null,
    created_at: new Date().toISOString(),
  };
  mem.memories.push(item);
  return { id: item.id };
}

export async function listSharedMemories() {
  if (hasDatabaseUrl()) {
    await ensureDatabaseReady();
    const res = await getPool().query(`
      SELECT sm.id, sm.caption, sm.created_at, m.message_text,
             sf.name AS sender_name, sf.character_key AS sender_character_key,
             rf.name AS recipient_name, rf.character_key AS recipient_character_key
      FROM shared_memories sm
      JOIN messages m ON m.id = sm.message_id
      JOIN users su ON su.id = m.sender_id
      JOIN friend_identities sf ON sf.id = su.friend_identity_id
      JOIN users ru ON ru.id = m.recipient_id
      JOIN friend_identities rf ON rf.id = ru.friend_identity_id
      WHERE sm.sender_consent = true
      ORDER BY sm.created_at DESC
    `);
    return res.rows;
  }
  return mem.memories
    .filter((sm) => sm.sender_consent)
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
    .map((sm) => {
      const m = mem.messages.find((x) => x.id === sm.message_id);
      const su = mem.users.find((x) => x.id === m?.sender_id);
      const sf = mem.identities.find((x) => x.id === su?.friend_identity_id);
      const ru = mem.users.find((x) => x.id === m?.recipient_id);
      const rf = mem.identities.find((x) => x.id === ru?.friend_identity_id);
      return {
        id: sm.id,
        caption: sm.caption,
        created_at: sm.created_at,
        message_text: m?.message_text || '',
        sender_name: sf?.name || 'Friend',
        sender_character_key: sf?.character_key || 'iron-man',
        recipient_name: rf?.name || 'Friend',
        recipient_character_key: rf?.character_key || 'iron-man',
      };
    });
}

// ---------- Admin Config & Overview ----------

export async function getAdminConfigHash() {
  if (hasDatabaseUrl()) {
    await ensureDatabaseReady();
    const res = await getPool().query('SELECT password_hash, claimed_at FROM admin_config WHERE id = 1');
    return res.rows[0] || { password_hash: null, claimed_at: null };
  }
  return mem.adminConfig;
}

export async function claimAdminPasswordHash(passwordHash) {
  if (hasDatabaseUrl()) {
    await ensureDatabaseReady();
    const res = await getPool().query(
      `UPDATE admin_config
       SET password_hash = $1, claimed_at = now(), updated_at = now()
       WHERE id = 1 AND password_hash IS NULL
       RETURNING claimed_at`,
      [passwordHash]
    );
    return res.rows.length > 0;
  }
  if (mem.adminConfig.password_hash) return false;
  mem.adminConfig.password_hash = passwordHash;
  mem.adminConfig.claimed_at = new Date().toISOString();
  return true;
}

export async function getAdminParticipants() {
  if (hasDatabaseUrl()) {
    await ensureDatabaseReady();
    const res = await getPool().query(`
      SELECT fi.id AS identity_id, fi.name, fi.character_key,
             u.id AS user_id, u.email, u.is_disabled, u.created_at AS registered_at,
             COALESCE((SELECT COUNT(*)::int FROM messages m WHERE m.sender_id = u.id), 0) AS sent_count,
             COALESCE((SELECT COUNT(*)::int FROM messages m WHERE m.recipient_id = u.id), 0) AS received_count
      FROM friend_identities fi
      LEFT JOIN users u ON u.friend_identity_id = fi.id
      ORDER BY fi.name ASC
    `);
    return res.rows;
  }
  return mem.identities
    .map((fi) => {
      const u = mem.users.find((x) => x.friend_identity_id === fi.id);
      return {
        identity_id: fi.id,
        name: fi.name,
        character_key: fi.character_key,
        user_id: u?.id || null,
        email: u?.email || null,
        is_disabled: u?.is_disabled || false,
        registered_at: u?.created_at || null,
        sent_count: u ? mem.messages.filter((m) => m.sender_id === u.id).length : 0,
        received_count: u ? mem.messages.filter((m) => m.recipient_id === u.id).length : 0,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function setUserDisabledStatus(userId, isDisabled) {
  if (hasDatabaseUrl()) {
    await ensureDatabaseReady();
    const res = await getPool().query(
      'UPDATE users SET is_disabled = $1, updated_at = now() WHERE id = $2 RETURNING id, is_disabled',
      [Boolean(isDisabled), userId]
    );
    if (isDisabled) {
      await getPool().query('DELETE FROM app_sessions WHERE user_id = $1', [userId]);
    }
    return res.rows[0] || null;
  }
  const u = mem.users.find((x) => x.id === userId);
  if (!u) return null;
  u.is_disabled = Boolean(isDisabled);
  u.updated_at = new Date().toISOString();
  if (isDisabled) {
    mem.sessions = mem.sessions.filter((s) => s.user_id !== userId);
  }
  return { id: u.id, is_disabled: u.is_disabled };
}
