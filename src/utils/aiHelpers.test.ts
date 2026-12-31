import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculatePaperStats,
  CHAT_RETENTION_MS,
  getChatCutoffMs,
  isAllowedImageMimeType,
  isChatMessageExpired,
  stripDataUrlPrefix,
  validatePaperGradePayload,
} from './aiHelpers';

test('isAllowedImageMimeType accepts only jpeg/png/webp', () => {
  assert.equal(isAllowedImageMimeType('image/jpeg'), true);
  assert.equal(isAllowedImageMimeType('image/png'), true);
  assert.equal(isAllowedImageMimeType('image/webp'), true);
  assert.equal(isAllowedImageMimeType('image/svg+xml'), false);
  assert.equal(isAllowedImageMimeType('application/pdf'), false);
});

test('stripDataUrlPrefix extracts base64 and safe mime type', () => {
  const res = stripDataUrlPrefix('data:image/jpeg;base64,/9j/4AAQSkZJRg==');
  assert.equal(res.mimeType, 'image/jpeg');
  assert.equal(res.base64, '/9j/4AAQSkZJRg==');

  const bad = stripDataUrlPrefix('data:image/svg+xml;base64,PHN2Zz4=');
  assert.equal(bad.mimeType, null);
});

test('24-hour chat retention helpers detect expired messages accurately', () => {
  const now = Date.parse('2026-12-29T12:00:00.000Z');
  assert.equal(getChatCutoffMs(now), now - CHAT_RETENTION_MS);

  // 23h59m ago is still valid
  assert.equal(isChatMessageExpired(now - CHAT_RETENTION_MS + 60_000, now), false);
  // 24h01m ago is expired
  assert.equal(isChatMessageExpired(now - CHAT_RETENTION_MS - 60_000, now), true);
  // ISO strings work identically
  assert.equal(isChatMessageExpired('2026-12-28T11:59:00.000Z', now), true);
  assert.equal(isChatMessageExpired('2026-12-28T12:05:00.000Z', now), false);
  // Missing timestamps are treated as not yet expired (optimistic serverTimestamp)
  assert.equal(isChatMessageExpired('', now), false);
  assert.equal(isChatMessageExpired(null, now), false);
});

test('validatePaperGradePayload clamps scores and keeps storage fields compact', () => {
  const longFeedback = 'أ'.repeat(1200);
  const normalized = validatePaperGradePayload(
    {
      score: 120,
      overallFeedback: longFeedback,
      strengths: 'ب'.repeat(500),
      improvements: 'ج'.repeat(500),
      questionGrades: [
        {
          questionLabel: 'س1',
          earnedPoints: 99,
          maxPoints: 10,
          status: 'invalid',
          studentAnswerSummary: 'د'.repeat(400),
          feedback: 'ه'.repeat(400),
        },
        {
          questionLabel: 'س2',
          earnedPoints: 3,
          maxPoints: 10,
          studentAnswerSummary: 'ناقصة',
          feedback: 'أكمل التعليل',
        },
      ],
    },
    20,
  );
  assert.equal(normalized.totalPoints, 20);
  assert.equal(normalized.score, 20);
  assert.equal(normalized.percentage, 100);
  assert.equal(normalized.overallFeedback.length, 600);
  assert.equal(normalized.strengths.length, 300);
  assert.equal(normalized.improvements.length, 300);
  assert.equal(normalized.questionGrades[0].earnedPoints, 10);
  assert.equal(normalized.questionGrades[0].status, 'correct');
  assert.equal(normalized.questionGrades[0].studentAnswerSummary.length, 180);
  assert.equal(normalized.questionGrades[0].feedback.length, 240);
  assert.equal(normalized.questionGrades[1].status, 'partial');
});

test('validatePaperGradePayload falls back to question sum when score missing', () => {
  const normalized = validatePaperGradePayload(
    {
      questionGrades: [
        { questionLabel: 'س1', earnedPoints: 4, maxPoints: 5 },
        { questionLabel: 'س2', earnedPoints: 2, maxPoints: 5 },
      ],
    },
    10,
  );
  assert.equal(normalized.score, 6);
  assert.equal(normalized.percentage, 60);
});

test('calculatePaperStats formats accurately', () => {
  assert.deepEqual(
    calculatePaperStats([{ percentage: 80 }, { percentage: 40 }, { percentage: 90 }]),
    { count: 3, averagePercentage: 70, passedCount: 2 },
  );
});
