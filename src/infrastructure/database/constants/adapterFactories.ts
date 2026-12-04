import { MysqlAdapter } from '../mysql/adapter/MysqlAdapter';
import { PostgresAdapter } from '../postgres/adapter/PostgresAdapter';
import { STANDARD_MYSQL_FLAVOR } from '../mysql/constants/standardMysqlFlavor';
import { STANDARD_POSTGRES_FLAVOR } from '../postgres/constants/standardPostgresFlavor';
import type { ConnectionTarget } from '../../../domain/connection/model/ConnectionTarget';
import type { DatabaseAdapter } from '../../../domain/database/ports/DatabaseAdapter';
import type { DriverId } from '../../../domain/driver/model/DriverId';

type AdapterFactory = (target: ConnectionTarget) => DatabaseAdapter;

export const ADAPTER_FACTORIES: Readonly<Record<DriverId, AdapterFactory>> = {
  postgres: (target) => new PostgresAdapter(target, STANDARD_POSTGRES_FLAVOR),
  mysql: (target) => new MysqlAdapter(target, STANDARD_MYSQL_FLAVOR),
  mariadb: (target) => new MysqlAdapter(target, STANDARD_MYSQL_FLAVOR),
};
