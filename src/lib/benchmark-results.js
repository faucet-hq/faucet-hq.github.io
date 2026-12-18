export const localCsv = {
  environment: 'Apple M4 Pro running macOS',
  current: { version: '1.18.2', rowsPerSecond: 1_024_314, rss: 18.28, seconds: 0.9763 },
};

export const comparison = {
  date: 'December 18, 2026',
  environment: 'Apple M4 Pro running OrbStack ARM64 Linux',
  faucetVersion: '1.18.2',
  faucetRevision: 'c5f29d8',
  meltanoVersion: '4.4.1',
  run: 'https://github.com/faucet-hq/faucet-stream/blob/aceeb2bb35052386cc8b965aeb762928d305507d/BENCHMARKS.md#results',
  scenarios: [
    {
      name: 'A — CSV → JSONL',
      bottleneck: 'parsing and serialization',
      faucet: { rowsPerSecond: 875_296, rss: 23.2891, seconds: 1.14247 },
      meltano: { rowsPerSecond: 20_129, rss: 339.6406, seconds: 49.68040 },
    },
    {
      name: 'B — Postgres → JSONL',
      bottleneck: 'typed row decoding',
      faucet: { rowsPerSecond: 582_887, rss: 19.9336, seconds: 1.71560 },
      meltano: { rowsPerSecond: 16_363, rss: 351.1562, seconds: 61.11295 },
    },
    {
      name: 'C — Postgres → Postgres',
      bottleneck: 'destination writes',
      faucet: { rowsPerSecond: 290_091, rss: 40.4141, seconds: 3.44720, method: 'COPY' },
      meltano: { rowsPerSecond: 13_401, rss: 489.4414, seconds: 74.62171, method: 'INSERT' },
    },
  ],
};

export const csv = comparison.scenarios[0];
export const databaseCopy = comparison.scenarios[2];
export const count = new Intl.NumberFormat('en-US');
export const shortCount = new Intl.NumberFormat('en-US', { notation: 'compact', maximumSignificantDigits: 3 });

export const speedup = ({ faucet, meltano }) => faucet.rowsPerSecond / meltano.rowsPerSecond;
export const memoryRatio = ({ faucet, meltano }) => meltano.rss / faucet.rss;
export const approximateRatio = (value) => `~${Math.round(value)}×`;

export const parquet = {
  environment: 'an Apple M4 Pro running OrbStack ARM64 Linux and PostgreSQL 16.16',
  row: { seconds: 39.080603299, rowsPerSecond: 255_881, rss: 372.59765625 },
  columnar: { seconds: 16.217248597, rowsPerSecond: 616_627, rss: 180.32421875 },
  run: 'https://github.com/faucet-hq/faucet-stream/blob/e2e50fd3faf2d8a7952562e1f59cf156badb85b3/BENCHMARKS.md#postgresql-to-parquet-in-the-production-cli',
};
export const parquetSpeedup = (parquet.row.seconds / parquet.columnar.seconds).toFixed(2);
export const parquetRssReduction = ((1 - parquet.columnar.rss / parquet.row.rss) * 100).toFixed(1);

export const arrowConversion = {
  environment: 'an Intel Xeon Platinum 8573C runner on Ubuntu 24.04',
  run: 'https://github.com/faucet-hq/faucet-stream/actions/runs/50009849901/job/154156435740',
  pages: [
    { rows: '1,000', production: '698.45 µs', legacy: '1.005 ms', parquet: '170.14 µs' },
    { rows: '10,000', production: '9.215 ms', legacy: '12.168 ms', parquet: '1.453 ms' },
    { rows: '50,000', production: '78.574 ms', legacy: '87.571 ms', parquet: '7.795 ms' },
  ],
};
