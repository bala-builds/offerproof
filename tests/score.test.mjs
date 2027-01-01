import test from 'node:test';
import assert from 'node:assert/strict';
import { scoreFindings } from '../lib/score.js';

const w = (weight) => ({ state: 'warning', weight });
const v = { state: 'verified' };
const u = { state: 'could_not_check' };

test('the score never exceeds 30', () => {
  const { score, level } = scoreFindings([w(12), w(12), w(12), w(9)], []);
  assert.equal(score, 30);
  assert.equal(level, 'high');
});

test('levels follow the deck thresholds', () => {
  assert.equal(scoreFindings([w(8)], []).level, 'high');
  assert.equal(scoreFindings([w(7)], []).level, 'caution');
  assert.equal(scoreFindings([w(4)], []).level, 'caution');
  assert.equal(scoreFindings([w(3)], []).level, 'low');
  assert.equal(scoreFindings([w(1)], []).level, 'low');
  assert.equal(scoreFindings([], []).level, 'clear');
});

test('a linked high-risk case adds 2 once, however many cases matched', () => {
  const one = scoreFindings([w(3)], [{ level: 'high' }]);
  const three = scoreFindings([w(3)], [{ level: 'high' }, { level: 'high' }, { level: 'high' }]);
  assert.equal(one.score, 5);
  assert.equal(three.score, 5);
});

test('a linked case that is not high risk adds nothing', () => {
  assert.equal(scoreFindings([w(3)], [{ level: 'caution' }]).score, 3);
});

test('counts are counted, not estimated', () => {
  const { counts } = scoreFindings([w(2), w(3), v, v, u], []);
  assert.deepEqual(counts, { verified: 2, warnings: 2, unknown: 1 });
});
