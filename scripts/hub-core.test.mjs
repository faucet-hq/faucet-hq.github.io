import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const window = {};
runInNewContext(readFileSync(new URL('../public/hub-core.js', import.meta.url), 'utf8'), { window });
const { card, starLabel, SORTS } = window.HubCore;

test('template cards display measured stars and ignore discussion posts', () => {
  const template = { name: 'example', trust: { stars: 0, posts: 7 } };
  assert.match(card('source', template), /0 stars/);
  assert.equal(starLabel({ trust: { stars: 1, posts: 8 } }), '1 star');
  assert.equal(starLabel({ trust: { stars: 3 } }), '3 stars');
  assert.doesNotMatch(card('sink', { name: 'old', trust: { posts: 35 } }), /star-count|★/);
  assert.equal(starLabel({ trust: { stars: '2' } }), '');
});

test('template sorting uses stars and ignores discussion posts', () => {
  const templates = [
    { name: 'active', trust: { posts: 30 } },
    { name: 'starred', trust: { stars: 4 } },
    { name: 'official', official: true, trust: { stars: 1 } },
  ];
  const names = (sort) => templates.slice().sort(sort).map((t) => t.name);
  assert.deepEqual(names(SORTS.stars), ['starred', 'official', 'active']);
  assert.deepEqual(names(SORTS.rank), ['official', 'starred', 'active']);
});
