import type { MysqlFlavor } from '../../mysql/model/MysqlFlavor';

// TiDB accepts READ ONLY only as a no-op, so read-only connections rely on the checks of the extension.
export const TIDB_FLAVOR: MysqlFlavor = {
  readOnlySessionSql: undefined,
};
