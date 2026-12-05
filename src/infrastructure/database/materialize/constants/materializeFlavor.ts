import type { PostgresFlavor } from '../../postgres/model/PostgresFlavor';
import { STANDARD_POSTGRES_FLAVOR } from '../../postgres/constants/standardPostgresFlavor';

// Materialize has no CONNECT privilege to check and no read-only session; its own catalogs start with mz_.
const LIST_DATABASES_SQL = `
  SELECT datname AS database_name
    FROM pg_catalog.pg_database
   WHERE NOT datistemplate
   ORDER BY datname`;

export const MATERIALIZE_FLAVOR: PostgresFlavor = {
  ...STANDARD_POSTGRES_FLAVOR,
  catalog: { listDatabasesSql: LIST_DATABASES_SQL },
  hiddenNamespacePrefixes: ['mz_'],
  hasReadOnlySession: false,
};
