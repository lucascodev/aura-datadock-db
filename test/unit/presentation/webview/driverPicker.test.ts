import { describe, expect, it } from 'vitest';
import { listDrivers } from '../../../../src/drivers/catalog/listDrivers';
import { filterDrivers } from '../../../../src/presentation/webview/connection/driverPicker/filterDrivers';
import { listDriverCategories } from '../../../../src/presentation/webview/connection/driverPicker/listDriverCategories';
import { monogramHue } from '../../../../src/presentation/webview/connection/driverPicker/monogramHue';

const drivers = listDrivers();
const ids = (found: readonly { readonly id: string }[]) => found.map((driver) => driver.id);

describe('driver picker', () => {
  it('lists All first, then only the categories that have drivers, with their counts', () => {
    const categories = listDriverCategories(drivers);
    expect(categories[0]).toEqual({ id: 'all', label: 'All', count: drivers.length });
    expect(categories.every((entry) => entry.count > 0)).toBe(true);
    expect(categories.map((entry) => entry.id)).toContain('distributed');
  });

  it('shows the drivers of the chosen category', () => {
    expect(ids(filterDrivers(drivers, '', 'distributed'))).toEqual(['cockroachdb', 'yugabytedb', 'tidb', 'oceanbase', 'cassandra', 'scylladb']);
    expect(ids(filterDrivers(drivers, '', 'search'))).toEqual(['elasticsearch', 'opensearch']);
    expect(ids(filterDrivers(drivers, '', 'keyValue'))).toEqual(['redis', 'valkey']);
    expect(filterDrivers(drivers, '', 'all')).toHaveLength(drivers.length);
  });

  it('searches every category by name, id or connection scheme, ignoring case and accents', () => {
    expect(ids(filterDrivers(drivers, 'server', 'distributed'))).toEqual(['sqlserver', 'percona']);
    expect(ids(filterDrivers(drivers, 'MSSQL', 'all'))).toEqual(['sqlserver']);
    expect(ids(filterDrivers(drivers, 'postgresql', 'all'))).toEqual(['postgres', 'aurora-postgresql']);
    expect(ids(filterDrivers(drivers, 'tí', 'all'))).toEqual(['tidb', 'timescaledb', 'elasticsearch']);
    expect(ids(filterDrivers(drivers, 'tidb', 'all'))).toEqual(['tidb']);
  });

  it('needs every word of the search to match', () => {
    expect(ids(filterDrivers(drivers, 'sql ser', 'all'))).toEqual(['sqlserver']);
    expect(ids(filterDrivers(drivers, 'redis', 'all'))).toEqual(['redis']);
    expect(filterDrivers(drivers, 'memcached', 'all')).toEqual([]);
  });

  it('gives each driver a stable color', () => {
    expect(monogramHue('postgres')).toBe(monogramHue('postgres'));
    expect(monogramHue('postgres')).not.toBe(monogramHue('mysql'));
    expect(monogramHue('sqlserver')).toBeGreaterThanOrEqual(0);
    expect(monogramHue('sqlserver')).toBeLessThan(360);
  });

  it('gives every driver a two-letter monogram and a category', () => {
    for (const driver of drivers) {
      expect(driver.monogram, driver.id).toMatch(/^\S{2}$/);
      expect(driver.category, driver.id).toBeTruthy();
    }
  });
});
