export const comparison = {
  date: '2026-12-17',
  environment: 'Four-vCPU GitHub runners on Ubuntu 24.04',
  run: 'https://github.com/faucet-hq/faucet-stream/actions/runs/50039297786',
  databaseRun: 'https://github.com/faucet-hq/faucet-stream/actions/runs/50024643299/job/154206600537',
  repeats: [2, 2, 5],
  scenarios: [
    {
      name: 'A — CSV → JSONL',
      bottleneck: 'parsing and serialization',
      faucet: { rowsPerSecond: 413_787, rss: 24.207, seconds: 2.4167 },
      meltano: { rowsPerSecond: 7_230, rss: 291.152, seconds: 138.3044 },
    },
    {
      name: 'B — Postgres → JSONL',
      bottleneck: 'typed row decoding',
      faucet: { rowsPerSecond: 225_723, rss: 23.3828, seconds: 4.4302 },
      meltano: { rowsPerSecond: 3_029, rss: 289.727, seconds: 330.1158 },
    },
    {
      name: 'C — Postgres → Postgres',
      bottleneck: 'destination writes',
      faucet: { rowsPerSecond: 128_957, rss: 56.2227, seconds: 7.7545, method: 'COPY' },
      meltano: { rowsPerSecond: 3_699, rss: 287.695, seconds: 270.3237, method: 'INSERT' },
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
  environment: 'Ubuntu 24.04, four AMD EPYC 9V74 vCPUs, and PostgreSQL 16.16 on loopback',
  row: { seconds: 67.94, rss: 371.6 },
  columnar: { seconds: 34.14, rss: 211.9 },
  run: 'https://github.com/faucet-hq/faucet-stream/actions/runs/50009658252/job/154155769883',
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
