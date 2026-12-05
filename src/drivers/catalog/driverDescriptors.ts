import type { DriverDescriptor } from '../../domain/driver/model/DriverDescriptor';
import { alloydbDriver } from '../alloydb/descriptor';
import { greenplumDriver } from '../greenplum/descriptor';
import { materializeDriver } from '../materialize/descriptor';
import { risingwaveDriver } from '../risingwave/descriptor';
import { neonDriver } from '../neon/descriptor';
import { supabaseDriver } from '../supabase/descriptor';
import { timescaledbDriver } from '../timescaledb/descriptor';
import { cockroachdbDriver } from '../cockroachdb/descriptor';
import { mariadbDriver } from '../mariadb/descriptor';
import { mongodbDriver } from '../mongodb/descriptor';
import { mysqlDriver } from '../mysql/descriptor';
import { postgresDriver } from '../postgres/descriptor';
import { sqlserverDriver } from '../sqlserver/descriptor';
import { tidbDriver } from '../tidb/descriptor';
import { yugabytedbDriver } from '../yugabytedb/descriptor';

export const DRIVER_DESCRIPTORS: readonly DriverDescriptor[] = [
  postgresDriver,
  mysqlDriver,
  mariadbDriver,
  sqlserverDriver,
  supabaseDriver,
  neonDriver,
  alloydbDriver,
  cockroachdbDriver,
  yugabytedbDriver,
  tidbDriver,
  timescaledbDriver,
  greenplumDriver,
  risingwaveDriver,
  materializeDriver,
  mongodbDriver,
];
