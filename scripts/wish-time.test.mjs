import {test} from 'node:test';
import assert from 'node:assert/strict';
import {advanceWish, readyAt, returnAt, endAt} from '../src/lib/train/WishTime.ts';

test('no elapsed time can start the return, even across a long background pause', () => {
  assert.equal(advanceWish(0, 3), 3);
  assert.equal(advanceWish(0, 60), readyAt);
  assert.equal(advanceWish(readyAt, 86400), readyAt);
  assert.ok(readyAt < returnAt);
});

test('the explicit return passes the hat before ending at the locomotive', () => {
  assert.ok(advanceWish(returnAt, 1) < 10.15);
  assert.ok(advanceWish(returnAt, 1.3) > 10.15);
  assert.equal(advanceWish(returnAt, 10), endAt);
});
