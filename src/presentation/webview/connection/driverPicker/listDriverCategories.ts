import type { DriverCategory } from '../../../../domain/driver/traits/model/DriverCategory';
import type { DriverDescriptor } from '../../../../domain/driver/model/DriverDescriptor';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import type { DriverCategoryEntry } from '../model/DriverCategoryEntry';

function categoryLabels(): Readonly<Record<DriverCategory, string>> {
  return {
    relational: l10n.t('Relational'),
    distributed: l10n.t('Distributed SQL'),
    analytical: l10n.t('Analytics'),
    embedded: l10n.t('Embedded'),
    document: l10n.t('Documents'),
    search: l10n.t('Search'),
    keyValue: l10n.t('Key-value'),
  };
}

// "All" comes first, then each category in this order, leaving out the ones with no driver.
export function listDriverCategories(drivers: readonly DriverDescriptor[]): DriverCategoryEntry[] {
  const labels = categoryLabels();
  const categories = (Object.keys(labels) as DriverCategory[])
    .map((id) => ({ id, label: labels[id], count: drivers.filter((driver) => driver.category === id).length }))
    .filter((entry) => entry.count > 0);
  return [{ id: 'all', label: l10n.t('All'), count: drivers.length }, ...categories];
}
