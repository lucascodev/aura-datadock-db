import { MysqlAdapter } from '../mysql/adapter/MysqlAdapter';
import { PostgresAdapter } from '../postgres/adapter/PostgresAdapter';
import { SqlServerAdapter } from '../sqlserver/adapter/SqlServerAdapter';
import { MongoAdapter } from '../mongodb/adapter/MongoAdapter';
import { SqliteAdapter } from '../sqlite/adapter/SqliteAdapter';
import { DuckDbAdapter } from '../duckdb/adapter/DuckDbAdapter';
import { OracleAdapter } from '../oracle/adapter/OracleAdapter';
import { BigQueryAdapter } from '../bigquery/adapter/BigQueryAdapter';
import { SnowflakeAdapter } from '../snowflake/adapter/SnowflakeAdapter';
import { HanaAdapter } from '../hana/adapter/HanaAdapter';
import { Db2Adapter } from '../db2/adapter/Db2Adapter';
import { CassandraAdapter } from '../cassandra/adapter/CassandraAdapter';
import { CASSANDRA_FLAVOR, SCYLLA_FLAVOR } from '../cassandra/constants/cassandraFlavors';
import { RedisAdapter } from '../redis/adapter/RedisAdapter';
import { REDIS_FLAVOR, VALKEY_FLAVOR } from '../redis/constants/redisFlavors';
import { SearchAdapter } from '../search/adapter/SearchAdapter';
import { ELASTICSEARCH_FLAVOR, OPENSEARCH_FLAVOR } from '../search/constants/searchFlavors';
import { TrinoAdapter } from '../trino/adapter/TrinoAdapter';
import { ClickHouseAdapter } from '../clickhouse/adapter/ClickHouseAdapter';
import { STANDARD_MYSQL_FLAVOR } from '../mysql/constants/standardMysqlFlavor';
import { STANDARD_POSTGRES_FLAVOR } from '../postgres/constants/standardPostgresFlavor';
import { COCKROACH_FLAVOR } from '../cockroachdb/constants/cockroachFlavor';
import { TIDB_FLAVOR } from '../tidb/constants/tidbFlavor';
import { STARROCKS_FLAVOR } from '../starrocks/constants/starrocksFlavor';
import { TIMESCALE_FLAVOR } from '../timescaledb/constants/timescaleFlavor';
import { RISINGWAVE_FLAVOR } from '../risingwave/constants/risingwaveFlavor';
import { MATERIALIZE_FLAVOR } from '../materialize/constants/materializeFlavor';
import type { ConnectionTarget } from '../../../domain/connection/model/ConnectionTarget';
import type { DatabaseAdapter } from '../../../domain/database/ports/DatabaseAdapter';
import type { DriverId } from '../../../domain/driver/model/DriverId';
import type { AdapterContext } from '../../../domain/database/model/AdapterContext';

type AdapterFactory = (target: ConnectionTarget, context: AdapterContext) => DatabaseAdapter;

export const ADAPTER_FACTORIES: Readonly<Record<DriverId, AdapterFactory>> = {
  postgres: (target) => new PostgresAdapter(target, STANDARD_POSTGRES_FLAVOR),
  cockroachdb: (target) => new PostgresAdapter(target, COCKROACH_FLAVOR),
  yugabytedb: (target) => new PostgresAdapter(target, STANDARD_POSTGRES_FLAVOR),
  timescaledb: (target) => new PostgresAdapter(target, TIMESCALE_FLAVOR),
  risingwave: (target) => new PostgresAdapter(target, RISINGWAVE_FLAVOR),
  materialize: (target) => new PostgresAdapter(target, MATERIALIZE_FLAVOR),
  supabase: (target) => new PostgresAdapter(target, STANDARD_POSTGRES_FLAVOR),
  neon: (target) => new PostgresAdapter(target, STANDARD_POSTGRES_FLAVOR),
  alloydb: (target) => new PostgresAdapter(target, STANDARD_POSTGRES_FLAVOR),
  greenplum: (target) => new PostgresAdapter(target, STANDARD_POSTGRES_FLAVOR),
  mysql: (target) => new MysqlAdapter(target, STANDARD_MYSQL_FLAVOR),
  mariadb: (target) => new MysqlAdapter(target, STANDARD_MYSQL_FLAVOR),
  tidb: (target) => new MysqlAdapter(target, TIDB_FLAVOR),
  percona: (target) => new MysqlAdapter(target, STANDARD_MYSQL_FLAVOR),
  'aurora-mysql': (target) => new MysqlAdapter(target, STANDARD_MYSQL_FLAVOR),
  oceanbase: (target) => new MysqlAdapter(target, STANDARD_MYSQL_FLAVOR),
  starrocks: (target) => new MysqlAdapter(target, STARROCKS_FLAVOR),
  doris: (target) => new MysqlAdapter(target, STARROCKS_FLAVOR),
  'aurora-postgresql': (target) => new PostgresAdapter(target, STANDARD_POSTGRES_FLAVOR),
  sqlserver: (target) => new SqlServerAdapter(target),
  oracle: (target, context) => new OracleAdapter(target, context),
  hana: (target) => new HanaAdapter(target),
  db2: (target, context) => new Db2Adapter(target, context),
  sqlite: (target) => new SqliteAdapter(target),
  duckdb: (target, context) => new DuckDbAdapter(target, context),
  trino: (target) => new TrinoAdapter(target),
  clickhouse: (target) => new ClickHouseAdapter(target),
  bigquery: (target) => new BigQueryAdapter(target),
  snowflake: (target) => new SnowflakeAdapter(target),
  cassandra: (target) => new CassandraAdapter(target, CASSANDRA_FLAVOR),
  scylladb: (target) => new CassandraAdapter(target, SCYLLA_FLAVOR),
  elasticsearch: (target) => new SearchAdapter(target, ELASTICSEARCH_FLAVOR),
  opensearch: (target) => new SearchAdapter(target, OPENSEARCH_FLAVOR),
  redis: (target) => new RedisAdapter(target, REDIS_FLAVOR),
  valkey: (target) => new RedisAdapter(target, VALKEY_FLAVOR),
  mongodb: (target) => new MongoAdapter(target),
};
