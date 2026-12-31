import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateRemoteSession,
  generateSessionId,
  isValidSessionId,
} from './sessionGuard';

test('generateSessionId creates unique valid IDs', () => {
  const first = generateSessionId();
  const second = generateSessionId();
  assert.equal(isValidSessionId(first), true);
  assert.equal(isValidSessionId(second), true);
  assert.notEqual(first, second);
  assert.ok(first.startsWith('sess_'));
});

test('isValidSessionId rejects empty or unsafe IDs', () => {
  assert.equal(isValidSessionId(''), false);
  assert.equal(isValidSessionId(null), false);
  assert.equal(isValidSessionId('short'), false);
  assert.equal(isValidSessionId('bad id with spaces'), false);
  assert.equal(isValidSessionId('a'.repeat(65)), false);
  assert.equal(isValidSessionId('sess_1234567890abcdef'), true);
});

test('evaluateRemoteSession keeps session while claiming or reading cache', () => {
  assert.equal(
    evaluateRemoteSession({
      remoteSessionId: 'sess_otherdevice1234',
      localSessionId: 'sess_thisdevice12345',
      isClaiming: true,
      fromCache: false,
    }),
    'keep',
  );
  assert.equal(
    evaluateRemoteSession({
      remoteSessionId: 'sess_otherdevice1234',
      localSessionId: 'sess_thisdevice12345',
      isClaiming: false,
      fromCache: true,
    }),
    'keep',
  );
  assert.equal(
    evaluateRemoteSession({
      remoteSessionId: '',
      localSessionId: null,
      isClaiming: false,
      fromCache: true,
    }),
    'keep',
  );
});

test('evaluateRemoteSession claims empty remote session on server', () => {
  assert.equal(
    evaluateRemoteSession({
      remoteSessionId: '',
      localSessionId: null,
      isClaiming: false,
      fromCache: false,
    }),
    'claim',
  );
  assert.equal(
    evaluateRemoteSession({
      remoteSessionId: '   ',
      localSessionId: 'sess_existing1234567',
      isClaiming: false,
      fromCache: false,
    }),
    'claim',
  );
});

test('evaluateRemoteSession keeps matching session and evicts mismatched session', () => {
  assert.equal(
    evaluateRemoteSession({
      remoteSessionId: 'sess_matching1234567',
      localSessionId: 'sess_matching1234567',
      isClaiming: false,
      fromCache: false,
    }),
    'keep',
  );
  assert.equal(
    evaluateRemoteSession({
      remoteSessionId: 'sess_device2_9999999',
      localSessionId: 'sess_device1_1111111',
      isClaiming: false,
      fromCache: false,
    }),
    'evict',
  );
  assert.equal(
    evaluateRemoteSession({
      remoteSessionId: 'sess_device2_9999999',
      localSessionId: null,
      isClaiming: false,
      fromCache: false,
    }),
    'evict',
  );
});
