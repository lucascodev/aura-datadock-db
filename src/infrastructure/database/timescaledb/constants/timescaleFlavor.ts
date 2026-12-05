import type { PostgresFlavor } from '../../postgres/model/PostgresFlavor';
import { STANDARD_POSTGRES_FLAVOR } from '../../postgres/constants/standardPostgresFlavor';

// The extension keeps its catalog and chunks in schemas of its own, which say nothing about the data.
export const TIMESCALE_FLAVOR: PostgresFlavor = {
  ...STANDARD_POSTGRES_FLAVOR,
  hiddenNamespacePrefixes: ['_timescaledb', 'timescaledb_'],
};
