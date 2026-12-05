import type { PostgresFlavor } from '../../postgres/model/PostgresFlavor';
import { STANDARD_POSTGRES_FLAVOR } from '../../postgres/constants/standardPostgresFlavor';

// RisingWave has no to_jsonb of a catalog row, so generated columns cannot be told apart, and its pg_index cannot be
// read column by column, so indexes are left out of the schema.
const LIST_COLUMNS_SQL = `
  SELECT c.relname AS table_name,
         a.attname AS column_name,
         pg_catalog.format_type(a.atttypid, a.atttypmod) AS data_type,
         a.attnotnull AS is_not_null,
         NULLIF(pg_catalog.pg_get_expr(d.adbin, d.adrelid), '') AS column_default,
         a.attidentity AS identity_kind,
         false AS is_computed
    FROM pg_catalog.pg_attribute a
    JOIN pg_catalog.pg_class c ON c.oid = a.attrelid
    JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
    LEFT JOIN pg_catalog.pg_attrdef d ON d.adrelid = a.attrelid AND d.adnum = a.attnum
   WHERE n.nspname = $1
     AND c.relkind IN ('r', 'p', 'v', 'm', 'f')
     AND a.attnum > 0
     AND NOT a.attisdropped
   ORDER BY c.relname, a.attnum`;

const NO_INDEXES_SQL = `
  SELECT c.relname AS table_name, c.relname AS index_name, false AS is_unique, false AS is_primary,
         c.relname AS definition, ARRAY[c.relname] AS column_names
    FROM pg_catalog.pg_class c
   WHERE false AND $1::text IS NOT NULL`;

export const RISINGWAVE_FLAVOR: PostgresFlavor = {
  ...STANDARD_POSTGRES_FLAVOR,
  catalog: { listColumnsSql: LIST_COLUMNS_SQL, listIndexesSql: NO_INDEXES_SQL },
  hiddenNamespacePrefixes: ['rw_catalog'],
  hasReadOnlySession: false,
};
