// Run: node --test tests/server.test.js
const test = require('node:test');
const assert = require('node:assert');
const { signJwt, verifyJwt, validateTask } = require('../server');

test('JWT sign and verify round-trip', () => {
  const token = signJwt({ sub: 1, email: 'demo@example.com' });
  assert.strictEqual(verifyJwt(token).email, 'demo@example.com');
});

test('JWT rejects tampered token', () => {
  const token = signJwt({ sub: 1 });
  assert.strictEqual(verifyJwt(token + 'x'), null);
});

test('validation accepts a good task', () => {
  assert.deepStrictEqual(validateTask({ title: 'Write tests', priority: 'high' }, false), []);
});

test('validation rejects short title and bad priority', () => {
  const errors = validateTask({ title: 'x', priority: 'urgent' }, false);
  assert.strictEqual(errors.length, 2);
});
