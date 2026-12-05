import type { DriverDescriptor } from '../../domain/driver/model/DriverDescriptor';
import { cockroachdbDriver } from '../cockroachdb/descriptor';
import { mariadbDriver } from '../mariadb/descriptor';
import { mongodbDriver } from '../mongodb/descriptor';
import { mysqlDriver } from '../mysql/descriptor';
import { postgresDriver } from '../postgres/descriptor';
import { sqlserverDriver } from '../sqlserver/descriptor';
import { tidbDriver } from '../tidb/descriptor';
import { yugabytedbDriver } from '../yugabytedb/descriptor';

export const DRIVER_DESCRIPTORS: readonly DriverDescriptor[] = [postgresDriver, mysqlDriver, mariadbDriver, cockroachdbDriver, yugabytedbDriver, tidbDriver, sqlserverDriver, mongodbDriver];
