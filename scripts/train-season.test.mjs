import {test} from 'node:test';
import assert from 'node:assert/strict';
import {trainCalendar, watchTrainSeason} from '../src/lib/train/TrainSeason.ts';

test('Christmas Express runs Dec 10 through Jan 10 inclusive in Beijing, every year', () => {
  for (const year of [2025, 2026, 2027, 2028]) {
    const start = Date.UTC(year, 11, 9, 16);
    const end = Date.UTC(year + 1, 0, 10, 16);
    assert.equal(trainCalendar(start - 1).christmas, false);
    assert.equal(trainCalendar(start).christmas, true);
    assert.equal(trainCalendar(Date.UTC(year, 11, 31, 16)).christmas, true);
    assert.equal(trainCalendar(end - 1).christmas, true);
    assert.equal(trainCalendar(end).christmas, false);
    assert.equal(trainCalendar(Date.UTC(year, 6, 1)).christmas, false);
  }
});

test('an open page rechecks at the next Beijing midnight, not the visitor’s midnight', () => {
  assert.equal(trainCalendar(Date.parse('2026-12-09T23:59:59.999+08:00')).untilMidnight, 1);
  assert.equal(trainCalendar(Date.parse('2027-01-10T00:00:00+08:00')).untilMidnight, 86_400_000);
  assert.equal(trainCalendar(Date.parse('2027-01-10T07:59:00-08:00')).untilMidnight, 60_000);
});

test('open tabs switch the avatar and train together once per seasonal boundary', context => {
  const previous = {window: globalThis.window, document: globalThis.document};
  const timers = new Map();
  globalThis.window = Object.assign(new EventTarget(), {
    setTimeout(callback, delay) { timers.set(callback, delay); return callback; },
    clearTimeout(callback) { timers.delete(callback); },
  });
  globalThis.document = Object.assign(new EventTarget(), {documentElement: {dataset: {}}});
  let now = Date.parse('2026-12-09T23:59:59+08:00');
  context.mock.method(Date, 'now', () => now);
  const events = [];
  try {
    const dispose = watchTrainSeason(christmas => {
      const name = christmas ? 'express' : 'regular';
      assert.equal(document.documentElement.dataset.season, christmas ? 'christmas' : 'regular');
      events.push(name);
      return () => events.push('stop ' + name);
    });
    const [midnight, delay] = [...timers][0];
    assert.equal(delay, 1000);
    now += delay;
    midnight();
    window.dispatchEvent(new Event('pageshow'));
    document.dispatchEvent(new Event('visibilitychange'));
    assert.deepEqual(events, ['regular', 'stop regular', 'express']);
    assert.equal(timers.size, 1);
    now = Date.parse('2027-01-11T00:00:00+08:00');
    document.dispatchEvent(new Event('visibilitychange'));
    dispose();
    assert.equal(document.documentElement.dataset.season, undefined);
    window.dispatchEvent(new Event('pageshow'));
    assert.deepEqual(events.slice(3), ['stop express', 'regular', 'stop regular']);
    assert.equal(timers.size, 0);
  } finally {
    Object.assign(globalThis, previous);
  }
});
