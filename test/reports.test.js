import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ago, asMessage, create, duplicateOf, inOrder, metres, problems, remove, seeAgain, setFixed } from '../src/reports.js';
import { examples } from '../src/examples.js';

const here = { lat: 32.0775, lng: 34.7745 };
const report = (over = {}) => ({ id: 'a', kind: 'pothole', text: '', ...here, photo: null, created: 1000, fixed: null, seen: 1, ...over });
const north = (m) => ({ lat: here.lat + m / 111195, lng: here.lng });

test('a report needs a kind and a place, and "other" needs words', () => {
  assert.deepEqual(problems({ kind: 'pothole', ...here }), {});
  assert.deepEqual(Object.keys(problems({})), ['kind', 'place']);
  assert.deepEqual(Object.keys(problems({ kind: 'other', text: '  ', ...here })), ['text']);
  assert.deepEqual(problems({ kind: 'other', text: 'Loose cable', ...here }), {});
});

test('a kind that only exists on every object is not a kind', () => {
  assert.ok(problems({ kind: 'constructor', ...here }).kind);
  assert.ok(problems({ kind: '__proto__', ...here }).kind);
});

test('places outside the earth are refused', () => {
  for (const bad of [{ lat: 91, lng: 0 }, { lat: 0, lng: 181 }, { lat: NaN, lng: 0 }, { lat: '32', lng: 34 }]) {
    assert.ok(problems({ kind: 'leak', ...bad }).place, JSON.stringify(bad));
  }
});

test('too long is refused at 281 characters and accepted at 280', () => {
  assert.deepEqual(problems({ kind: 'leak', text: 'x'.repeat(280), ...here }), {});
  assert.ok(problems({ kind: 'leak', text: 'x'.repeat(281), ...here }).text);
});

test('a new report is trimmed, rounded to about a metre, open and seen once', () => {
  const made = create({ kind: 'leak', text: '  by the gate ', lat: 32.077512345, lng: 34.774598765 }, { id: 'n', now: 5 });
  assert.deepEqual(made, { id: 'n', kind: 'leak', text: 'by the gate', lat: 32.07751, lng: 34.7746, photo: null, created: 5, fixed: null, seen: 1 });
});

test('distance matches a known one', () => {
  // London to Paris is about 344 km.
  const km = metres({ lat: 51.5074, lng: -0.1278 }, { lat: 48.8566, lng: 2.3522 }) / 1000;
  assert.ok(Math.abs(km - 343.6) < 1, `${km}`);
  assert.equal(metres(here, here), 0);
});

test('distance is short across the date line', () => {
  assert.ok(metres({ lat: 0, lng: 179.9999 }, { lat: 0, lng: -179.9999 }) < 30);
});

test('the same kind within 30 metres is a duplicate, 32 metres is not', () => {
  assert.equal(duplicateOf({ kind: 'pothole', ...north(28) }, [report()]).report.id, 'a');
  assert.equal(duplicateOf({ kind: 'pothole', ...north(32) }, [report()]), null);
});

test('another kind, or one that was fixed, is never a duplicate', () => {
  assert.equal(duplicateOf({ kind: 'leak', ...here }, [report()]), null);
  assert.equal(duplicateOf({ kind: 'pothole', ...here }, [report({ fixed: 2000 })]), null);
});

test('of two near ones the closer is offered', () => {
  const found = duplicateOf({ kind: 'pothole', ...here }, [report({ id: 'far', ...north(20) }), report({ id: 'near', ...north(5) })]);
  assert.equal(found.report.id, 'near');
  assert.equal(Math.round(found.distance), 5);
});

test('changes touch one report and never the list they were given', () => {
  const list = Object.freeze([Object.freeze(report()), Object.freeze(report({ id: 'b' }))]);
  assert.deepEqual(seeAgain(list, 'b').map((r) => r.seen), [1, 2]);
  assert.deepEqual(setFixed(list, 'a', 9).map((r) => r.fixed), [9, null]);
  assert.deepEqual(remove(list, 'a').map((r) => r.id), ['b']);
});

test('open before fixed, then most seen, then newest', () => {
  const list = [report({ id: 'fixed', fixed: 1, seen: 9 }), report({ id: 'old', created: 1 }), report({ id: 'new', created: 2 }), report({ id: 'seen', seen: 5 })];
  assert.deepEqual(inOrder(list).map((r) => r.id), ['seen', 'new', 'old', 'fixed']);
});

test('the message has the place, a map link and no empty line', () => {
  const text = asMessage(report({ created: Date.UTC(2026, 11, 31), seen: 3 }));
  assert.match(text, /^Pothole at 32\.07750, 34\.77450\nMap: https:\/\/www\.openstreetmap\.org\/\?mlat=32\.0775&mlon=34\.7745/);
  assert.match(text, /Reported 2026-12-31, seen 3 times\.$/);
  assert.doesNotMatch(text, /\n\n/);
});

test('ages read like a person wrote them', () => {
  const minute = 60e3, hour = 60 * minute, day = 24 * hour;
  for (const [age, words] of [[0, 'just now'], [59 * minute, '59 min ago'], [hour, '1 hour ago'], [23 * hour, '23 hours ago'], [day, 'yesterday'], [3 * day, '3 days ago']]) {
    assert.equal(ago(0, age), words);
  }
});

test('every example is a report the form would accept', () => {
  for (const example of examples(1e12)) assert.deepEqual(problems(example), {}, example.id);
});
