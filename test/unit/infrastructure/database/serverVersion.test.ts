import { describe, expect, it } from 'vitest';
import { extractServerVersion } from '../../../../src/infrastructure/database/version/extractServerVersion';

describe('extractServerVersion', () => {
  it.each([
    ['PostgreSQL 16.4 (Debian 16.4-1.pgdg120+2) on x86_64-pc-linux-gnu', '16.4'],
    ['PostgreSQL 11.2-YB-2.20.1.0-b0 on x86_64-pc-linux-gnu', '2.20.1.0'],
    ['CockroachDB CCL v23.1.11 (x86_64-pc-linux-gnu, built 2023/09/27)', '23.1.11'],
    ['8.0.36', '8.0.36'],
    ['11.2.2-MariaDB-1:11.2.2+maria~ubu2204', '11.2.2'],
    ['8.0.11-TiDB-v7.5.0', '7.5.0'],
    ['16.0.4105.2', '16.0.4105.2'],
    ['PostgreSQL 13.14.0-RisingWave-3.1.2 (f9581c23)', '3.1.2'],
    ['PostgreSQL 9.5 on x86_64-unknown-linux-gnu (Materialize 26.53.0)', '26.53.0'],
  ])('reads the version of %s', (text, version) => {
    expect(extractServerVersion(text)).toBe(version);
  });

  it('gives nothing when the text has no version', () => {
    expect(extractServerVersion('unknown')).toBeUndefined();
  });
});
