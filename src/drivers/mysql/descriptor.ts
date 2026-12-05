import type { DriverDescriptor } from '../../domain/driver/model/DriverDescriptor';
import { mysqlDialect } from './mysqlDialect';
import { fullCapabilities } from '../standard/fullCapabilities';
import { resolveMysqlCredentials } from './resolveMysqlCredentials';

export const mysqlDriver: DriverDescriptor = {
  id: 'mysql',
  label: 'MySQL',
  monogram: 'My',
  category: 'relational',
  defaultPort: 3306,
  connectionSchemes: ['mysql'],
  dialect: mysqlDialect,
  capabilities: fullCapabilities,
  authentication: 'password',
  docker: {
    imagePatterns: [/(^|\/)(mysql|percona)/i],
    resolveCredentials: resolveMysqlCredentials,
  },
};
