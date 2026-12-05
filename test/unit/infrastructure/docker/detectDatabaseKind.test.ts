import { describe, expect, it } from 'vitest';
import { detectDatabaseKind } from '../../../../src/infrastructure/docker/discovery/detectDatabaseKind';

describe('detectDatabaseKind', () => {
  it.each([
    ['postgres:17', 'postgres'],
    ['postgis/postgis:16-3.4', 'postgres'],
    ['timescale/timescaledb:latest-pg16', 'timescaledb'],
    ['supabase/postgres:15.8.1.060', 'supabase'],
    ['pgvector/pgvector:pg17', 'postgres'],
    ['mysql:8.4', 'mysql'],
    ['percona:8', 'percona'],
    ['starrocks/allin1-ubuntu:latest', 'starrocks'],
    ['bitnami/mariadb:11', 'mariadb'],
    ['mariadb@sha256:abc', 'mariadb'],
  ])('detects %s as %s', (image, kind) => {
    expect(detectDatabaseKind(image)).toBe(kind);
  });

  it.each(['memcached:1.6', 'nginx:latest', 'node:22'])('ignores %s', (image) => {
    expect(detectDatabaseKind(image)).toBeUndefined();
  });
});
