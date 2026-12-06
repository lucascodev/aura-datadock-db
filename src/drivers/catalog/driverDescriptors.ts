import type { DriverDescriptor } from '../../domain/driver/model/DriverDescriptor';
import { alloydbDriver } from '../alloydb/descriptor';
import { greenplumDriver } from '../greenplum/descriptor';
import { materializeDriver } from '../materialize/descriptor';
import { risingwaveDriver } from '../risingwave/descriptor';
import { neonDriver } from '../neon/descriptor';
import { supabaseDriver } from '../supabase/descriptor';
import { timescaledbDriver } from '../timescaledb/descriptor';
import { auroraMysqlDriver } from '../aurora-mysql/descriptor';
import { auroraPostgresqlDriver } from '../aurora-postgresql/descriptor';
import { dorisDriver } from '../doris/descriptor';
import { oceanbaseDriver } from '../oceanbase/descriptor';
import { perconaDriver } from '../percona/descriptor';
import { starrocksDriver } from '../starrocks/descriptor';
import { cockroachdbDriver } from '../cockroachdb/descriptor';
import { cassandraDriver } from '../cassandra/descriptor';
import { scylladbDriver } from '../scylladb/descriptor';
import { elasticsearchDriver } from '../elasticsearch/descriptor';
import { opensearchDriver } from '../opensearch/descriptor';
import { redisDriver } from '../redis/descriptor';
import { valkeyDriver } from '../valkey/descriptor';
import { clickhouseDriver } from '../clickhouse/descriptor';
import { sqliteDriver } from '../sqlite/descriptor';
import { duckdbDriver } from '../duckdb/descriptor';
import { mariadbDriver } from '../mariadb/descriptor';
import { mongodbDriver } from '../mongodb/descriptor';
import { mysqlDriver } from '../mysql/descriptor';
import { postgresDriver } from '../postgres/descriptor';
import { sqlserverDriver } from '../sqlserver/descriptor';
import { oracleDriver } from '../oracle/descriptor';
import { hanaDriver } from '../hana/descriptor';
import { db2Driver } from '../db2/descriptor';
import { tidbDriver } from '../tidb/descriptor';
import { trinoDriver } from '../trino/descriptor';
import { bigqueryDriver } from '../bigquery/descriptor';
import { snowflakeDriver } from '../snowflake/descriptor';
import { yugabytedbDriver } from '../yugabytedb/descriptor';

export const DRIVER_DESCRIPTORS: readonly DriverDescriptor[] = [
  postgresDriver,
  mysqlDriver,
  mariadbDriver,
  sqlserverDriver,
  oracleDriver,
  hanaDriver,
  db2Driver,
  supabaseDriver,
  neonDriver,
  alloydbDriver,
  perconaDriver,
  auroraMysqlDriver,
  auroraPostgresqlDriver,
  cockroachdbDriver,
  yugabytedbDriver,
  tidbDriver,
  oceanbaseDriver,
  timescaledbDriver,
  greenplumDriver,
  risingwaveDriver,
  materializeDriver,
  starrocksDriver,
  dorisDriver,
  trinoDriver,
  clickhouseDriver,
  bigqueryDriver,
  snowflakeDriver,
  cassandraDriver,
  scylladbDriver,
  sqliteDriver,
  duckdbDriver,
  mongodbDriver,
  elasticsearchDriver,
  opensearchDriver,
  redisDriver,
  valkeyDriver,
];
