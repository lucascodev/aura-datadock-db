import type { DriverCategoryFilter } from './DriverCategoryFilter';

export interface DriverCategoryEntry {
  readonly id: DriverCategoryFilter;
  readonly label: string;
  readonly count: number;
}
