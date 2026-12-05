import { describe, expect, it } from 'vitest';
import { findDriverByImage } from '../../../src/drivers/catalog/findDriverByImage';
import { resolveCredentials } from '../../../src/infrastructure/docker/discovery/resolveCredentials';
import { countChangedDocuments } from '../../../src/infrastructure/database/search/adapter/countChangedDocuments';
import { toSearchRows } from '../../../src/infrastructure/database/search/results/toSearchRows';

describe('Elasticsearch and OpenSearch drivers', () => {
  it('finds the official images and leaves their web interfaces out', () => {
    expect(findDriverByImage('docker.elastic.co/elasticsearch/elasticsearch:9.5.7')?.id).toBe('elasticsearch');
    expect(findDriverByImage('elasticsearch:9.5.7')?.id).toBe('elasticsearch');
    expect(findDriverByImage('opensearchproject/opensearch:3.10.1')?.id).toBe('opensearch');
    expect(findDriverByImage('docker.elastic.co/kibana/kibana:9.5.7')).toBeUndefined();
    expect(findDriverByImage('opensearchproject/opensearch-dashboards:3.10.1')).toBeUndefined();
  });

  it('reads the superuser, the password and whether the container answers over TLS', () => {
    expect(resolveCredentials('elasticsearch', { ELASTIC_PASSWORD: 'pw' })).toEqual({ user: 'elastic', password: 'pw', tlsMode: 'required' });
    expect(resolveCredentials('elasticsearch', { ELASTIC_PASSWORD: 'pw', 'xpack.security.http.ssl.enabled': 'false' })).toEqual({ user: 'elastic', password: 'pw', tlsMode: undefined });
    expect(resolveCredentials('elasticsearch', { ES_SETTING_XPACK_SECURITY_ENABLED: 'false' })).toEqual({ user: '' });
    expect(resolveCredentials('opensearch', { OPENSEARCH_INITIAL_ADMIN_PASSWORD: 'Pw-2026!' })).toEqual({ user: 'admin', password: 'Pw-2026!', tlsMode: 'required' });
    expect(resolveCredentials('opensearch', { DISABLE_SECURITY_PLUGIN: 'true' })).toEqual({ user: '' });
  });

  it('lays out hits, SQL replies, aggregations, lists and plain text as grids', () => {
    const hits = { hits: { hits: [{ _index: 'a', _id: '1', _source: { status: 'paid', tags: ['x'] } }, { _index: 'b', _id: '2', _source: { total: 3 } }] } };
    expect(toSearchRows({ status: 200, body: hits })).toEqual({ columns: ['_id', '_index', 'status', 'tags', 'total'], rows: [['1', 'a', 'paid', '["x"]', null], ['2', 'b', null, null, 3]] });
    const opensearchSql = { schema: [{ name: 'status', type: 'keyword' }], datarows: [['paid']], total: 1 };
    expect(toSearchRows({ status: 200, body: opensearchSql })).toMatchObject({ columns: ['status'], columnTypes: ['keyword'], rows: [['paid']] });
    const buckets = { hits: { hits: [] }, aggregations: { days: { buckets: [{ key: 1, key_as_string: '2026-01-01', doc_count: 2, revenue: { value: 9 } }] } } };
    expect(toSearchRows({ status: 200, body: buckets })).toEqual({ columns: ['key', 'doc_count', 'revenue'], rows: [['2026-01-01', 2, 9]] });
    expect(toSearchRows({ status: 200, body: { hits: { hits: [] }, aggregations: { avg_total: { value: 4.5 } } } }).rows).toEqual([[4.5]]);
    expect(toSearchRows({ status: 200, body: [{ index: 'orders', health: 'green' }] })).toEqual({ columns: ['index', 'health'], rows: [['orders', 'green']] });
    expect(toSearchRows({ status: 200, body: 'green orders\nyellow logs\n' }).rows).toEqual([['green orders'], ['yellow logs']]);
    expect(toSearchRows({ status: 404, body: '' })).toEqual({ columns: ['status'], rows: [[404]] });
  });

  it('counts the documents a write changed', () => {
    expect(countChangedDocuments({ result: 'updated' })).toBe(1);
    expect(countChangedDocuments({ result: 'not_found' })).toBe(0);
    expect(countChangedDocuments({ deleted: 7, total: 7 })).toBe(7);
    expect(countChangedDocuments({ items: [{ index: {} }, { index: { error: {} } }] })).toBe(1);
    expect(countChangedDocuments({ acknowledged: true })).toBeUndefined();
  });
});
