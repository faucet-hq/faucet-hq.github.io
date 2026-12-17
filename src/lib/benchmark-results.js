export const localCsv = {
  environment: 'Apple M4 Pro',
  previous: { version: '1.14.0', rowsPerSecond: 877_439, rss: 18.44, seconds: 1.1397 },
  current: { version: '1.18.2', rowsPerSecond: 1_024_314, rss: 18.28, seconds: 0.9763 },
};
export const localCsvImprovement = ((localCsv.current.rowsPerSecond / localCsv.previous.rowsPerSecond - 1) * 100).toFixed(1);

export const comparison = {
  date: 'October 16, 2026',
  environment: 'Apple M3 Pro with macOS 26.7.1',
  faucetVersion: '1.14.0',
  meltanoVersion: '4.4.1',
  run: 'https://github.com/faucet-hq/faucet-stream/blob/c5f29d8dea9ba061477c3a7307fdd5afb802b20b/BENCHMARKS.md#results',
  scenarios: [
    {
      name: 'A — CSV → JSONL',
      bottleneck: 'parsing and serialization',
      faucet: { rowsPerSecond: 700_574, rss: 20.1, seconds: 1.43 },
      meltano: { rowsPerSecond: 8_698, rss: 818.8, seconds: 114.97 },
    },
    {
      name: 'B — Postgres → JSONL',
      bottleneck: 'typed row decoding',
      faucet: { rowsPerSecond: 191_124, rss: 21.7, seconds: 5.23 },
      meltano: { rowsPerSecond: 7_931, rss: 621.0, seconds: 126.08 },
    },
    {
      name: 'C — Postgres → Postgres',
      bottleneck: 'destination writes',
      faucet: { rowsPerSecond: 117_147, rss: 33.8, seconds: 8.54, method: 'COPY' },
      meltano: { rowsPerSecond: 12_186, rss: 690.3, seconds: 82.06, method: 'INSERT' },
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
