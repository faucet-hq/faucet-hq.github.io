import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const window = {};
runInNewContext(readFileSync(new URL('../public/hub-core.js', import.meta.url), 'utf8'), { window });
const { card, postLabel, SORTS } = window.HubCore;

test('template cards report only measured discussion posts', () => {
  const template = { name: 'example', trust: { posts: 0, stars: 7 } };
  assert.match(card('source', template), /0 posts/);
  assert.equal(postLabel({ trust: { posts: 1, stars: 8 } }), '1 post');
  assert.equal(postLabel({ trust: { posts: 3 } }), '3 posts');
  assert.doesNotMatch(card('sink', { name: 'old', trust: { stars: 35 } }), /post-count|★/);
  assert.equal(postLabel({ trust: { posts: '2' } }), '');
});

test('template sorting uses posts and ignores legacy star totals', () => {
  const templates = [
    { name: 'legacy', trust: { stars: 30 } },
    { name: 'active', trust: { posts: 4 } },
    { name: 'official', official: true, trust: { posts: 1 } },
  ];
  const names = (sort) => templates.slice().sort(sort).map((t) => t.name);
  assert.deepEqual(names(SORTS.posts), ['active', 'official', 'legacy']);
  assert.deepEqual(names(SORTS.rank), ['official', 'active', 'legacy']);
});
