import type { PostgresFlavor } from '../../postgres/model/PostgresFlavor';

// CockroachDB has no pg_cancel_backend: queries are cancelled by id, looked up from the session.
export const COCKROACH_FLAVOR: PostgresFlavor = {
  sessionIdSql: 'SHOW session_id',
  cancelSessionSql: 'CANCEL QUERIES IF EXISTS (SELECT query_id FROM [SHOW CLUSTER STATEMENTS] WHERE session_id = $1)',
};
