import type { MysqlFlavor } from '../../mysql/model/MysqlFlavor';

// StarRocks has no read-only session, and VERSION() reports the MySQL version it imitates.
export const STARROCKS_FLAVOR: MysqlFlavor = {
  readOnlySessionSql: undefined,
  serverVersionSql: 'SELECT current_version() AS version',
};
