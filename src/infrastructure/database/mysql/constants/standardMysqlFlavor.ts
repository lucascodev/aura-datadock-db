import type { MysqlFlavor } from '../model/MysqlFlavor';

export const STANDARD_MYSQL_FLAVOR: MysqlFlavor = {
  readOnlySessionSql: 'SET SESSION TRANSACTION READ ONLY',
};
