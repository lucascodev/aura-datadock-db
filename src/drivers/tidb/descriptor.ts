import type { SqlDriverDescriptor } from '../../domain/driver/model/SqlDriverDescriptor';
import { mysqlDialect } from '../mysql/mysqlDialect';
import { fullCapabilities } from '../standard/fullCapabilities';
import { resolveTidbCredentials } from './resolveTidbCredentials';

export const tidbDriver: SqlDriverDescriptor = {
  dataModel: 'relational',
  id: 'tidb',
  label: 'TiDB',
  monogram: 'Ti',
  category: 'distributed',
  defaultPort: 4000,
  connectionSchemes: ['tidb'],
  dialect: { ...mysqlDialect, assistantName: 'TiDB' },
  capabilities: fullCapabilities,
  authentication: 'optional',
  docker: {
    imagePatterns: [/(^|\/)tidb/i],
    resolveCredentials: resolveTidbCredentials,
  },
};
