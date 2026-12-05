import type { DriverDescriptor } from '../../../../domain/driver/model/DriverDescriptor';
import type { DriverCategoryFilter } from '../model/DriverCategoryFilter';

function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

// A search looks at every category, so a driver is never hidden by the category left selected.
export function filterDrivers(drivers: readonly DriverDescriptor[], query: string, category: DriverCategoryFilter): DriverDescriptor[] {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  if (terms.length === 0) {
    return drivers.filter((driver) => category === 'all' || driver.category === category);
  }
  return drivers.filter((driver) => {
    const haystack = normalize([driver.label, driver.id, ...driver.connectionSchemes].join(' '));
    return terms.every((term) => haystack.includes(term));
  });
}
