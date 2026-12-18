import {test} from 'node:test';
import assert from 'node:assert/strict';
import {snowStation} from '../src/lib/train/SnowStation.ts';

test('the present unlocks on landing and stays available after the train leaves', () => {
  const station = snowStation({});
  station.resize(710);
  for (const seconds of [-1, 0, .48]) {
    station.update(seconds, .016, false, true, 0);
    assert.equal(station.inviting, false);
    assert.equal(station.warm, 0);
  }
  for (const seconds of [.49, 6, 16, 42, 3600]) {
    station.update(seconds, .016, false, true, 0);
    assert.equal(station.inviting, true);
    assert.ok(station.warm > 0);
    assert.equal(station.star.x, 355);
  }
});

test('a delivered present stays centered and still in reduced motion after resize', () => {
  const station = snowStation({});
  station.resize(1064);
  station.update(9, 0, true, true, 0);
  assert.equal(station.star.x, 532);
  station.resize(286);
  station.update(9, .1, true, true, 0);
  assert.equal(station.star.x, 143);
  assert.equal(station.inviting, true);
  assert.equal(station.warm, 0);
});
