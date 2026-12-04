import type { PostgresFlavor } from '../model/PostgresFlavor';

export const STANDARD_POSTGRES_FLAVOR: PostgresFlavor = {
  sessionIdSql: 'SELECT pg_catalog.pg_backend_pid() AS session_id',
  cancelSessionSql: 'SELECT pg_catalog.pg_cancel_backend($1)',
};
