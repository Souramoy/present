import { ALLOWED_FRIEND_NAMES } from '../src/config/friends.js';

export const ALLOWED_AUDIO_MIME_TYPES = new Set([
  'audio/webm',
  'audio/ogg',
  'audio/mp4',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/aac',
]);

export const MAX_AUDIO_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_AUDIO_DURATION_SECONDS = 90;
export const MAX_MESSAGE_LENGTH = 2000;

export function normalizeMimeType(rawMime) {
  if (typeof rawMime !== 'string') return '';
  return rawMime.split(';')[0].trim().toLowerCase();
}

/**
 * @param {Date | string | number} revealAt
 * @param {Date | string | number} [now]
 */
export function isRevealUnlocked(revealAt, now = new Date()) {
  const revealMs = revealAt instanceof Date ? revealAt.getTime() : typeof revealAt === 'number' ? revealAt : Date.parse(revealAt);
  const nowMs = now instanceof Date ? now.getTime() : typeof now === 'number' ? now : Date.parse(now);
  if (Number.isNaN(revealMs) || Number.isNaN(nowMs)) return false;
  return nowMs >= revealMs;
}

export function computeCountdownParts(targetIso, nowMs = Date.now()) {
  const targetMs = Date.parse(targetIso);
  if (Number.isNaN(targetMs)) {
    return { unlocked: false, days: 0, hours: 0, minutes: 0, seconds: 0, totalMs: 0 };
  }
  const diff = targetMs - nowMs;
  if (diff <= 0) {
    return { unlocked: true, days: 0, hours: 0, minutes: 0, seconds: 0, totalMs: 0 };
  }
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  return { unlocked: false, days, hours, minutes, seconds, totalMs: diff };
}

export function computeVillageProgress(totalWishesInput) {
  const totalWishes = Math.max(0, Math.floor(Number(totalWishesInput) || 0));
  const housesUnlocked = Math.min(12, 2 + Math.floor(totalWishes / 3));
  const treesUnlocked = Math.min(18, 3 + Math.floor(totalWishes / 2));
  const lampsUnlocked = Math.min(14, 2 + Math.floor(totalWishes / 2));
  const snowmenUnlocked = Math.min(8, 1 + Math.floor(totalWishes / 4));
  const giftsPlaced = Math.min(40, totalWishes);

  let stageName = 'Quiet Snowfall';
  let nextMilestone = 5;
  if (totalWishes >= 30) {
    stageName = 'Grand Starlight Capital';
    nextMilestone = 50;
  } else if (totalWishes >= 20) {
    stageName = 'Illuminated Alpine Town';
    nextMilestone = 30;
  } else if (totalWishes >= 10) {
    stageName = 'Lantern Square Village';
    nextMilestone = 20;
  } else if (totalWishes >= 5) {
    stageName = 'Warm Hearth Hamlet';
    nextMilestone = 10;
  }

  return {
    totalWishes,
    housesUnlocked,
    treesUnlocked,
    lampsUnlocked,
    snowmenUnlocked,
    giftsPlaced,
    stageName,
    nextMilestone,
    progressPercent: Math.min(100, Math.round((totalWishes / Math.max(nextMilestone, 1)) * 100)),
  };
}

export function validateEmail(email) {
  if (typeof email !== 'string') return false;
  const trimmed = email.trim().toLowerCase();
  if (trimmed.length < 5 || trimmed.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

export function validateRegistrationInput({ name, email, password, confirmPassword }) {
  if (!name || !ALLOWED_FRIEND_NAMES.has(name)) {
    return { valid: false, error: 'Please select one of the 10 predefined friend identities.' };
  }
  if (!validateEmail(email)) {
    return { valid: false, error: 'Please enter a valid email address.' };
  }
  if (typeof password !== 'string' || password.length < 8) {
    return { valid: false, error: 'Password must be at least 8 characters long.' };
  }
  if (password.length > 128) {
    return { valid: false, error: 'Password must be 128 characters or fewer.' };
  }
  if (password !== confirmPassword) {
    return { valid: false, error: 'Passwords do not match.' };
  }
  return {
    valid: true,
    cleanName: name,
    cleanEmail: email.trim().toLowerCase(),
  };
}

export function validateAudioConstraints({ mimeType, sizeBytes, durationSeconds }) {
  const normalized = normalizeMimeType(mimeType);
  if (!ALLOWED_AUDIO_MIME_TYPES.has(normalized)) {
    return {
      valid: false,
      error: `Unsupported audio format (${normalized || 'unknown'}). Use WebM, Ogg, MP4, MP3, or WAV.`,
    };
  }
  const size = Number(sizeBytes);
  if (!Number.isFinite(size) || size <= 0 || size > MAX_AUDIO_SIZE_BYTES) {
    return {
      valid: false,
      error: 'Voice recording must be between 1 byte and 10 MB.',
    };
  }
  if (durationSeconds !== undefined && durationSeconds !== null) {
    const duration = Number(durationSeconds);
    if (!Number.isFinite(duration) || duration <= 0 || duration > MAX_AUDIO_DURATION_SECONDS + 2) {
      return {
        valid: false,
        error: `Voice recording cannot exceed ${MAX_AUDIO_DURATION_SECONDS} seconds.`,
      };
    }
  }
  return { valid: true, normalizedMimeType: normalized, sizeBytes: Math.round(size) };
}

export function validateWishInput({ senderId, recipientId, messageText, audioObjectKey }) {
  if (!senderId || !recipientId) {
    return { valid: false, error: 'Sender and recipient are required.' };
  }
  if (senderId === recipientId) {
    return { valid: false, error: 'You cannot send a secret wish to yourself.' };
  }
  const cleanText = typeof messageText === 'string' ? messageText.trim() : '';
  const cleanAudioKey = typeof audioObjectKey === 'string' ? audioObjectKey.trim() : '';

  if (!cleanText && !cleanAudioKey) {
    return { valid: false, error: 'Add a written wish, a voice recording, or both.' };
  }
  if (cleanText.length > MAX_MESSAGE_LENGTH) {
    return { valid: false, error: `Message text must be ${MAX_MESSAGE_LENGTH} characters or fewer.` };
  }
  if (cleanAudioKey && (!cleanAudioKey.startsWith(`wishes/${senderId}/`) || cleanAudioKey.includes('..'))) {
    return { valid: false, error: 'Invalid voice recording reference.' };
  }
  return {
    valid: true,
    cleanText: cleanText || null,
    cleanAudioKey: cleanAudioKey || null,
  };
}

// Strict pre-reveal sanitizer: never returns sender info, text, timestamps, or audio keys before reveal.
export function sanitizeGiftListForResponse(rows, revealed) {
  const safeRows = Array.isArray(rows) ? rows : [];
  if (!revealed) {
    return {
      revealed: false,
      totalReceived: safeRows.length,
      boxes: safeRows.map((_, idx) => ({
        boxNumber: idx + 1,
        sealed: true,
      })),
      gifts: [],
    };
  }

  return {
    revealed: true,
    totalReceived: safeRows.length,
    boxes: [],
    gifts: safeRows.map((row) => ({
      id: row.id,
      senderName: row.sender_name,
      senderCharacterKey: row.sender_character_key,
      messageText: row.message_text || '',
      hasAudio: Boolean(row.audio_object_key),
      audioMimeType: row.audio_mime_type || null,
      audioDurationSeconds: row.audio_duration_seconds ? Number(row.audio_duration_seconds) : null,
      createdAt: row.created_at,
      reactions: Array.isArray(row.reactions) ? row.reactions : [],
      sharedToWall: Boolean(row.shared_to_wall),
    })),
  };
}

export function gradeQuizSubmission(answers, questions) {
  const answerMap = answers && typeof answers === 'object' ? answers : {};
  let score = 0;
  const results = questions.map((q) => {
    const selected = Number(answerMap[q.id]);
    const correct = selected === q.answerIndex;
    if (correct) score += 1;
    return { id: q.id, correct, correctIndex: q.answerIndex };
  });
  return {
    score,
    totalQuestions: questions.length,
    results,
  };
}
