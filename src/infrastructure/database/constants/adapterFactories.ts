import { MysqlAdapter } from '../mysql/adapter/MysqlAdapter';
import { PostgresAdapter } from '../postgres/adapter/PostgresAdapter';
import { SqlServerAdapter } from '../sqlserver/adapter/SqlServerAdapter';
import { MongoAdapter } from '../mongodb/adapter/MongoAdapter';
import { STANDARD_MYSQL_FLAVOR } from '../mysql/constants/standardMysqlFlavor';
import { STANDARD_POSTGRES_FLAVOR } from '../postgres/constants/standardPostgresFlavor';
import { COCKROACH_FLAVOR } from '../cockroachdb/constants/cockroachFlavor';
import { TIDB_FLAVOR } from '../tidb/constants/tidbFlavor';
import type { ConnectionTarget } from '../../../domain/connection/model/ConnectionTarget';
import type { DatabaseAdapter } from '../../../domain/database/ports/DatabaseAdapter';
import type { DriverId } from '../../../domain/driver/model/DriverId';

type AdapterFactory = (target: ConnectionTarget) => DatabaseAdapter;

export const ADAPTER_FACTORIES: Readonly<Record<DriverId, AdapterFactory>> = {
  postgres: (target) => new PostgresAdapter(target, STANDARD_POSTGRES_FLAVOR),
  cockroachdb: (target) => new PostgresAdapter(target, COCKROACH_FLAVOR),
  yugabytedb: (target) => new PostgresAdapter(target, STANDARD_POSTGRES_FLAVOR),
  mysql: (target) => new MysqlAdapter(target, STANDARD_MYSQL_FLAVOR),
  mariadb: (target) => new MysqlAdapter(target, STANDARD_MYSQL_FLAVOR),
  tidb: (target) => new MysqlAdapter(target, TIDB_FLAVOR),
  sqlserver: (target) => new SqlServerAdapter(target),
  mongodb: (target) => new MongoAdapter(target),
};
