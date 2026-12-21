const REPO = 'faucet-hq/faucet-stream';
const CHANGELOG_URL = `https://github.com/${REPO}/blob/`;
const RAW_URL = `https://raw.githubusercontent.com/${REPO}/`;
const HEADLINE_CRATES = ['faucet-cli', 'faucet-stream', 'faucet-core'];
const SECTION_ORDER = ['Features', 'Bug Fixes', 'Performance'];

async function fetchAll(fetcher) {
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'faucet-hq-site' };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const all = [];
  for (let page = 1; page <= 30; page++) {
    const r = await fetcher(`https://api.github.com/repos/${REPO}/releases?per_page=100&page=${page}`, { headers });
    if (!r.ok) throw new Error(`GitHub releases: HTTP ${r.status}`);
    const batch = await r.json();
    all.push(...batch);
    if (batch.length < 100) break;
  }
  return all;
}

// "faucet-source-rest-v1.6.0" → { crate: "faucet-source-rest", version: "1.6.0" }
export function splitTag(tag) {
  const m = /^(.*)-v(\d+\.\d+\.\d+.*)$/.exec(tag || '');
  return m ? { crate: m[1], version: m[2] } : { crate: tag, version: '' };
}

// A release body is release-plz / git-cliff markdown: "### Section" headings over "- item" bullets.
export function parseBody(body) {
  const sections = {};
  let current = 'Other';
  for (const raw of (body || '').split('\n')) {
    const line = raw.trim();
    const h = /^#{2,4}\s+(.+)$/.exec(line);
    if (h) { current = h[1].replace(/[^\w\s]/g, '').trim() || 'Other'; continue; }
    const b = /^[-*]\s+(.+)$/.exec(line);
    // Dependency-bump boilerplate from the release tooling says nothing to a reader.
    if (b && !/^Updated the following local packages/i.test(b[1])) (sections[current] ||= []).push(b[1]);
  }
  return sections;
}

// "text ([#577](https://…/pull/577))" → { text, pr: 577, url }
export function splitItem(item) {
  const m = /\s*\(\[#(\d+)\]\(([^)]+)\)\)\s*$/.exec(item);
  let text = m ? item.slice(0, m.index).trim() : item.trim();
  // git-cliff writes the conventional-commit scope as "*(scope)* ".
  const sc = /^\*\(([^)]+)\)\*\s*/.exec(text);
  const scope = sc ? sc[1].split(',').map((x) => x.trim()).filter(Boolean) : [];
  if (sc) text = text.slice(sc[0].length);
  return { text, scope, pr: m ? Number(m[1]) : null, url: m ? m[2] : null };
}

function crateTable(release) {
  if (splitTag(release.tag_name).crate !== 'faucet-cli') return [];
  const lines = (release.body || '').split('\n');
  const start = lines.findIndex((line) => line.trim() === '## Crates in this release');
  if (start < 0) return [];
  const crates = [];
  for (const raw of lines.slice(start + 1)) {
    const line = raw.trim();
    if (/^#{1,2}\s/.test(line)) break;
    const cells = /^\|(.+)\|$/.exec(line)?.[1].split('|').map((cell) => cell.trim());
    if (cells?.length !== 4) continue;
    const crate = /^`(faucet-[a-z0-9_-]+)`$/.exec(cells[0])?.[1];
    const version = /(?:^|→\s*)(\d+\.\d+\.\d+(?:[-+][\w.+-]+)?)(?: \(new\))?$/.exec(cells[1])?.[1];
    if (!crate || !version || crate === 'faucet-cli') continue;
    const link = /^\[CHANGELOG\.md\]\(([^\s)]+)\)$/.exec(cells[2])?.[1];
    const path = link?.startsWith(CHANGELOG_URL) ? link.slice(CHANGELOG_URL.length) : '';
    const tagged = path.startsWith(`${crate}-v${version}/`) && /^[\w.+/-]+\/CHANGELOG\.md$/.test(path) && !path.split('/').includes('..');
    const url = tagged ? link : `https://crates.io/crates/${crate}/${version}`;
    crates.push({ crate, version, url, rawUrl: tagged ? RAW_URL + path : null });
  }
  return crates;
}

function versionNotes(body, version) {
  const lines = body.split('\n');
  const start = lines.findIndex((line) => {
    const heading = /^##\s+\[?(\d+\.\d+\.\d+(?:[-+][\w.+-]+)?)(?=\]|\s|$)/.exec(line.trim());
    return heading?.[1] === version;
  });
  if (start < 0) return '';
  const end = lines.findIndex((line, i) => i > start && /^##\s/.test(line.trim()));
  return lines.slice(start + 1, end < 0 ? lines.length : end).join('\n');
}

function published(release) {
  return !release.draft && !release.prerelease && release.published_at;
}

async function loadCrateNotes(releases, fetcher) {
  const jobs = new Map();
  for (const release of releases.filter(published)) {
    for (const { rawUrl, version } of crateTable(release)) {
      if (rawUrl) jobs.set(rawUrl, version);
    }
  }
  const queue = [...jobs];
  const notes = new Map();
  let next = 0;
  let failures = 0;
  await Promise.all(Array.from({ length: Math.min(8, queue.length) }, async () => {
    while (next < queue.length) {
      const [url, version] = queue[next++];
      try {
        const response = await fetcher(url, { signal: AbortSignal.timeout(10_000) });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        notes.set(url, versionNotes(await response.text(), version));
      } catch {
        failures++;
      }
    }
  }));
  if (failures) console.warn(`Changelog: ${failures} crate changelog(s) could not be loaded`);
  return notes;
}

function addNotes(day, crate, body) {
  for (const [name, items] of Object.entries(parseBody(body))) {
    if (!day.sections.has(name)) day.sections.set(name, new Map());
    const section = day.sections.get(name);
    for (const it of items) {
      const item = splitItem(it);
      const key = item.text.toLowerCase();
      const seen = section.get(key);
      if (seen) seen.crates.add(crate);
      else section.set(key, { ...item, crates: new Set([crate]) });
    }
  }
}

export function group(releases, crateNotes = new Map()) {
  const days = new Map();
  for (const r of releases) {
    if (!published(r)) continue;
    const day = r.published_at.slice(0, 10);
    const { crate, version } = splitTag(r.tag_name);
    if (!days.has(day)) days.set(day, { day, crates: new Map(), sections: new Map() });
    const d = days.get(day);
    d.crates.set(`${crate}@${version}`, { crate, version, url: r.html_url });
    addNotes(d, crate, r.body);
    for (const { crate, version, url, rawUrl } of crateTable(r)) {
      const key = `${crate}@${version}`;
      if (!d.crates.has(key)) d.crates.set(key, { crate, version, url });
      addNotes(d, crate, crateNotes.get(rawUrl));
    }
  }
  return [...days.values()]
    .sort((a, b) => b.day.localeCompare(a.day))
    .map((d) => {
      const crates = [...d.crates.values()].sort((a, b) => a.crate.localeCompare(b.crate));
      const head = HEADLINE_CRATES.map((c) => crates.find((x) => x.crate === c)).find(Boolean) || crates[0];
      const names = [...d.sections.keys()].sort((a, b) => {
        const ia = SECTION_ORDER.indexOf(a), ib = SECTION_ORDER.indexOf(b);
        return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b);
      });
      return {
        day: d.day,
        head,
        crates,
        sections: names.map((n) => ({ name: n, items: [...d.sections.get(n).values()].map((i) => ({ ...i, crates: [...i.crates].sort() })) })),
      };
    });
}

export async function loadReleases(fetcher = fetch) {
  try {
    const releases = await fetchAll(fetcher);
    return { entries: group(releases, await loadCrateNotes(releases, fetcher)), error: null };
  } catch (e) {
    return { entries: [], error: String(e.message || e) };
  }
}
