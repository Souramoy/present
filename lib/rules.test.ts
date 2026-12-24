import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isRevealUnlocked,
  computeCountdownParts,
  computeVillageProgress,
  validateRegistrationInput,
  validateAudioConstraints,
  validateWishInput,
  sanitizeGiftListForResponse,
  gradeQuizSubmission,
} from './rules.js';
import { QUIZ_QUESTIONS } from '../src/config/event.js';

const REVEAL_ISO = '2026-12-24T18:30:00.000Z'; // 25 Dec 2026 00:00 IST

test('server-controlled reveal unlocks strictly at 25 Dec 2026 00:00 IST', () => {
  assert.equal(isRevealUnlocked(REVEAL_ISO, '2026-12-24T18:29:59.999Z'), false);
  assert.equal(isRevealUnlocked(REVEAL_ISO, '2026-12-24T18:30:00.000Z'), true);
  assert.equal(isRevealUnlocked(REVEAL_ISO, '2026-12-25T05:00:00.000Z'), true);
  assert.equal(isRevealUnlocked('invalid-date', Date.now()), false);
});

test('countdown math computes days, hours, minutes, seconds cleanly', () => {
  const oneHourBefore = Date.parse(REVEAL_ISO) - 3665000;
  const parts = computeCountdownParts(REVEAL_ISO, oneHourBefore);
  assert.equal(parts.unlocked, false);
  assert.equal(parts.days, 0);
  assert.equal(parts.hours, 1);
  assert.equal(parts.minutes, 1);
  assert.equal(parts.seconds, 5);

  const after = computeCountdownParts(REVEAL_ISO, Date.parse(REVEAL_ISO) + 1000);
  assert.equal(after.unlocked, true);
  assert.equal(after.totalMs, 0);
});

test('pre-reveal sanitizer leaks ZERO sender names, text, IDs, or audio keys', () => {
  const mockRows = [
    {
      id: 'msg-secret-1',
      sender_name: 'Souramoy',
      sender_character_key: 'iron-man',
      message_text: 'Merry Christmas!',
      audio_object_key: 'wishes/u1/secret.webm',
      audio_mime_type: 'audio/webm',
      audio_duration_seconds: 12,
      created_at: '2026-12-24T10:00:00.000Z',
    },
  ];
  const locked = sanitizeGiftListForResponse(mockRows, false);
  const serialized = JSON.stringify(locked);
  assert.equal(locked.revealed, false);
  assert.equal(locked.totalReceived, 1);
  assert.equal(locked.gifts.length, 0);
  assert.equal(locked.boxes.length, 1);
  assert.equal(serialized.includes('Souramoy'), false);
  assert.equal(serialized.includes('Merry Christmas'), false);
  assert.equal(serialized.includes('secret.webm'), false);
  assert.equal(serialized.includes('msg-secret-1'), false);

  const unlocked = sanitizeGiftListForResponse(mockRows, true);
  assert.equal(unlocked.revealed, true);
  assert.equal(unlocked.gifts.length, 1);
  assert.equal(unlocked.gifts[0].senderName, 'Souramoy');
  assert.equal(unlocked.gifts[0].hasAudio, true);
});

test('registration validation blocks custom names and weak passwords', () => {
  assert.equal(
    validateRegistrationInput({
      name: 'RandomHacker',
      email: 'a@b.com',
      password: 'password123',
      confirmPassword: 'password123',
    }).valid,
    false
  );
  assert.equal(
    validateRegistrationInput({
      name: 'rupsa',
      email: 'Rupsa@Example.com',
      password: 'strongpassword',
      confirmPassword: 'strongpassword',
    }).valid,
    true
  );
  assert.equal(
    validateRegistrationInput({
      name: 'Souramoy',
      email: 's@example.com',
      password: 'short',
      confirmPassword: 'short',
    }).valid,
    false
  );
  assert.equal(
    validateRegistrationInput({
      name: 'Souramoy',
      email: 's@example.com',
      password: 'password123',
      confirmPassword: 'differentpassword',
    }).valid,
    false
  );
});

test('audio upload validation enforces MIME, size, and duration constraints', () => {
  assert.equal(
    validateAudioConstraints({ mimeType: 'audio/webm;codecs=opus', sizeBytes: 500000, durationSeconds: 30 }).valid,
    true
  );
  assert.equal(
    validateAudioConstraints({ mimeType: 'application/javascript', sizeBytes: 500, durationSeconds: 5 }).valid,
    false
  );
  assert.equal(
    validateAudioConstraints({ mimeType: 'audio/webm', sizeBytes: 15 * 1024 * 1024, durationSeconds: 20 }).valid,
    false
  );
  assert.equal(
    validateAudioConstraints({ mimeType: 'audio/mp4', sizeBytes: 100000, durationSeconds: 120 }).valid,
    false
  );
});

test('wish validation blocks self-messages, empty wishes, and forged audio paths', () => {
  assert.equal(
    validateWishInput({ senderId: 'u1', recipientId: 'u1', messageText: 'Hi self', audioObjectKey: '' }).valid,
    false
  );
  assert.equal(
    validateWishInput({ senderId: 'u1', recipientId: 'u2', messageText: '   ', audioObjectKey: '' }).valid,
    false
  );
  assert.equal(
    validateWishInput({
      senderId: 'u1',
      recipientId: 'u2',
      messageText: '',
      audioObjectKey: 'wishes/other-user/steal.webm',
    }).valid,
    false
  );
  assert.equal(
    validateWishInput({
      senderId: 'u1',
      recipientId: 'u2',
      messageText: 'Warm holiday cheer!',
      audioObjectKey: '',
    }).valid,
    true
  );
});

test('village progress evolves monotonically with wishes sent', () => {
  const start = computeVillageProgress(0);
  const mid = computeVillageProgress(12);
  const high = computeVillageProgress(35);
  assert.equal(start.housesUnlocked, 2);
  assert.ok(mid.housesUnlocked > start.housesUnlocked);
  assert.ok(high.treesUnlocked >= mid.treesUnlocked);
  assert.equal(high.stageName, 'Grand Starlight Capital');
});

test('quiz grading computes exact server-side score', () => {
  const answers: Record<string, number> = {};
  for (const q of QUIZ_QUESTIONS) answers[q.id] = q.answerIndex;
  const perfect = gradeQuizSubmission(answers, QUIZ_QUESTIONS);
  assert.equal(perfect.score, QUIZ_QUESTIONS.length);

  const partial = gradeQuizSubmission({ q1: 1, q2: 0 }, QUIZ_QUESTIONS);
  assert.equal(partial.score, 1);
});
