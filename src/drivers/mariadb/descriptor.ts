import type { SqlDriverDescriptor } from '../../domain/driver/model/SqlDriverDescriptor';
import { mysqlDialect } from '../mysql/mysqlDialect';
import { fullCapabilities } from '../standard/fullCapabilities';
import { resolveMysqlCredentials } from '../mysql/resolveMysqlCredentials';

export const mariadbDriver: SqlDriverDescriptor = {
  dataModel: 'relational',
  id: 'mariadb',
  label: 'MariaDB',
  monogram: 'Ma',
  category: 'relational',
  defaultPort: 3306,
  connectionSchemes: ['mariadb'],
  dialect: { ...mysqlDialect, assistantName: 'MariaDB' },
  capabilities: fullCapabilities,
  authentication: 'password',
  docker: {
    imagePatterns: [/(^|\/)mariadb/i],
    resolveCredentials: resolveMysqlCredentials,
  },
};
