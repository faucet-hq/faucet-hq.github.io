import assert from 'node:assert/strict';
import test from 'node:test';
import { group, loadReleases } from '../src/lib/releases.js';

const github = 'https://github.com/faucet-hq/faucet-stream';
const releaseDay = '2026-12-21T11:21:19Z';

function release(tag, body, published_at = releaseDay) {
  return { tag_name: tag, body, published_at, html_url: `${github}/releases/tag/${tag}` };
}

test('combined release counts the table rows and groups only the listed versions’ notes', async () => {
  const body = `### Bug Fixes
- Restore accurate output

## Crates in this release

| Crate | Version | Changelog | crates.io |
|---|---|---|---|
| \`faucet-cli\` | 1.18.2 → 1.19.0 | [CHANGELOG.md](${github}/blob/faucet-cli-v1.19.0/cli/CHANGELOG.md) | — |
| \`faucet-core\` | 1.17.0 → 1.18.0 | [CHANGELOG.md](${github}/blob/faucet-core-v1.18.0/crates/core/CHANGELOG.md) | — |
| \`faucet-common-feed\` | 1.0.0 (new) | [CHANGELOG.md](${github}/blob/faucet-common-feed-v1.0.0/crates/common/feed/CHANGELOG.md) | — |
`;
  const calls = [];
  const { entries: [entry], error } = await loadReleases(async (url) => {
    calls.push(url);
    if (url.startsWith('https://api.github.com/')) return Response.json([release('faucet-cli-v1.19.0', body)]);
    if (url.includes('faucet-core-v1.18.0')) {
      return new Response(`## [1.18.1] - 2026-12-22
### Bug Fixes
- A newer fix
## [1.18.0](${github}/compare/old...new) - 2026-12-21
### Bug Fixes
- Restore accurate output
- Preserve records on retry
## [1.17.0] - 2026-11-12
### Bug Fixes
- An older fix
`);
    }
    return new Response('unavailable', { status: 503 });
  });

  assert.equal(error, null);
  assert.equal(calls.length, 3);
  assert.deepEqual(entry.head, { crate: 'faucet-cli', version: '1.19.0', url: `${github}/releases/tag/faucet-cli-v1.19.0` });
  assert.deepEqual(entry.crates.map(({ crate, version }) => [crate, version]), [
    ['faucet-cli', '1.19.0'], ['faucet-common-feed', '1.0.0'], ['faucet-core', '1.18.0'],
  ]);
  assert.equal(entry.crates[1].url, `${github}/blob/faucet-common-feed-v1.0.0/crates/common/feed/CHANGELOG.md`);
  assert.deepEqual(entry.sections[0].items.map(({ text, crates }) => [text, crates]), [
    ['Restore accurate output', ['faucet-cli', 'faucet-core']],
    ['Preserve records on retry', ['faucet-core']],
  ]);
});

test('historical GitHub releases keep their crate chips and shared note attribution', () => {
  const day = '2026-11-13T10:54:00Z';
  const [entry] = group([
    release('faucet-core-v1.17.0', '### Features\n- Shared feature', day),
    release('faucet-cli-v1.18.2', '### Features\n- Shared feature', day),
  ]);
  assert.equal(entry.head.crate, 'faucet-cli');
  assert.deepEqual(entry.crates.map(({ crate, url }) => [crate, url]), [
    ['faucet-cli', `${github}/releases/tag/faucet-cli-v1.18.2`],
    ['faucet-core', `${github}/releases/tag/faucet-core-v1.17.0`],
  ]);
  assert.deepEqual(entry.sections[0].items[0].crates, ['faucet-cli', 'faucet-core']);
});
