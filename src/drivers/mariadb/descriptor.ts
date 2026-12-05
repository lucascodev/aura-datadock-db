import type { DriverDescriptor } from '../../domain/driver/model/DriverDescriptor';
import { mysqlDialect } from '../mysql/mysqlDialect';
import { fullCapabilities } from '../standard/fullCapabilities';
import { resolveMysqlCredentials } from '../mysql/resolveMysqlCredentials';

export const mariadbDriver: DriverDescriptor = {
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
