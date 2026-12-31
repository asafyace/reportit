import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load, save } from '../src/store.js';
import { fit } from '../src/photo.js';
import { examples } from '../src/examples.js';

function storage(limit = Infinity) {
  const data = new Map();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem(key, value) {
      if (value.length > limit) throw new DOMException('full', 'QuotaExceededError');
      data.set(key, value);
    },
  };
}
const list = examples(1e12);
const photo = 'data:image/jpeg;base64,' + 'A'.repeat(5000);

test('what is saved comes back the same', () => {
  const s = storage();
  save(s, list);
  assert.deepEqual(load(s), list);
});

test('nothing saved, or something broken, gives an empty list', () => {
  const s = storage();
  assert.deepEqual(load(s), []);
  for (const bad of ['{', '{"a":1}', 'null', '7']) {
    s.setItem('reportit.v2', bad);
    assert.deepEqual(load(s), [], bad);
  }
  assert.deepEqual(load({ getItem() { throw new Error('blocked'); } }), []);
});

test('a damaged report is left out and the good ones stay', () => {
  const s = storage();
  const bad = [null, 5, { ...list[0], lat: 'x' }, { ...list[0], kind: 'dragon' }, { ...list[0], photo: 'https://example.com/spy.gif' }];
  s.setItem('reportit.v2', JSON.stringify([...bad, list[1]]));
  assert.deepEqual(load(s), [list[1]]);
});

test('when the browser is full the new photo goes and the report stays', () => {
  const s = storage(3000);
  const next = [...list, { ...list[0], id: 'new', photo }];
  const saved = save(s, next, 'new');
  assert.equal(saved.photoLost, true);
  assert.equal(load(s).at(-1).id, 'new');
  assert.equal(load(s).at(-1).photo, null);
});

test('when even that fails nothing changes', () => {
  const s = storage(500);
  save(s, list.slice(0, 1));
  assert.equal(save(s, [...list, { ...list[0], id: 'new', photo }], 'new'), null);
  assert.equal(load(s).length, 1);
});

test('photos shrink to 800 on the long side, keep their shape and never grow', () => {
  assert.deepEqual(fit(4032, 3024), { width: 800, height: 600 });
  assert.deepEqual(fit(3024, 4032), { width: 600, height: 800 });
  assert.deepEqual(fit(300, 200), { width: 300, height: 200 });
  assert.deepEqual(fit(9000, 3), { width: 800, height: 1 });
});
