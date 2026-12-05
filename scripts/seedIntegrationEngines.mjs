import { readFileSync } from 'node:fs';
import mysql from 'mysql2/promise';
import pg from 'pg';
import { Connection, Request } from 'tedious';

// These images have no docker-entrypoint-initdb.d, so their seed is applied here.
const POSTGRES_SEED = 'docs/seed/postgres.sql';
const MYSQL_SEED = 'docs/seed/mysql.sql';
const SQLSERVER_SEED = 'docs/seed/sqlserver.sql';
// Must match MSSQL_SA_PASSWORD in docker-compose.test.yml.
const SQLSERVER_ADMIN_PASSWORD = 'Datadock!2026';
const TEST_USER = 'datadock';
const TEST_PASSWORD = 'datadock';
const READY_ATTEMPTS = 90;
const READY_INTERVAL_MS = 2000;

const seedStatements = (path) =>
  readFileSync(path, 'utf8')
    .split(/;\s*\n/)
    .map((statement) => statement.trim())
    .filter((statement) => statement.length > 0);

async function retryUntilReady(connect) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await connect();
    } catch (error) {
      if (attempt === READY_ATTEMPTS) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, READY_INTERVAL_MS));
    }
  }
}

async function runOnPostgres(config, statements) {
  const client = await retryUntilReady(async () => {
    const candidate = new pg.Client(config);
    await candidate.connect();
    return candidate;
  });
  try {
    for (const statement of statements) {
      await client.query(statement);
    }
  } finally {
    await client.end();
  }
}

async function seedCockroach(port) {
  const root = { host: '127.0.0.1', port, user: 'root', database: 'defaultdb' };
  await runOnPostgres(root, ['CREATE DATABASE shop', `CREATE USER ${TEST_USER}`, `GRANT admin TO ${TEST_USER}`]);
  // SERIAL makes random ids by default; the tests expect 1, 2, 3 like Postgres.
  await runOnPostgres({ ...root, database: 'shop' }, ["SET serial_normalization = 'sql_sequence'", ...seedStatements(POSTGRES_SEED)]);
}

async function seedYugabyte(port) {
  const admin = { host: '127.0.0.1', port, user: 'yugabyte', password: 'yugabyte', database: 'yugabyte' };
  await runOnPostgres(admin, [`CREATE ROLE ${TEST_USER} SUPERUSER LOGIN PASSWORD '${TEST_PASSWORD}'`, 'CREATE DATABASE shop']);
  await runOnPostgres({ ...admin, user: TEST_USER, password: TEST_PASSWORD, database: 'shop' }, seedStatements(POSTGRES_SEED));
}

async function seedTidb(port) {
  const connection = await retryUntilReady(() => mysql.createConnection({ host: '127.0.0.1', port, user: 'root' }));
  try {
    await connection.query('CREATE DATABASE shop');
    await connection.query('USE shop');
    for (const statement of seedStatements(MYSQL_SEED)) {
      await connection.query(statement);
    }
    await connection.query(`ALTER USER root IDENTIFIED BY '${TEST_PASSWORD}'`);
  } finally {
    await connection.end();
  }
}

function openSqlServer(port, database) {
  return new Promise((resolve, reject) => {
    const connection = new Connection({
      server: '127.0.0.1',
      authentication: { type: 'default', options: { userName: 'sa', password: SQLSERVER_ADMIN_PASSWORD } },
      options: { port, database, encrypt: false, trustServerCertificate: true },
    });
    connection.connect((error) => (error ? reject(error) : resolve(connection)));
  });
}

function runOnSqlServer(connection, statement) {
  return new Promise((resolve, reject) => {
    connection.execSqlBatch(new Request(statement, (error) => (error ? reject(error) : resolve())));
  });
}

async function seedSqlServerDatabase(port, database, statements) {
  const connection = await retryUntilReady(() => openSqlServer(port, database));
  try {
    for (const statement of statements) {
      await runOnSqlServer(connection, statement);
    }
  } finally {
    connection.close();
  }
}

async function seedSqlServer(port) {
  await seedSqlServerDatabase(port, 'master', [
    'CREATE DATABASE shop',
    // The tests share one password across engines, which is too simple for the default password policy.
    `CREATE LOGIN ${TEST_USER} WITH PASSWORD = '${TEST_PASSWORD}', CHECK_POLICY = OFF`,
    `ALTER SERVER ROLE sysadmin ADD MEMBER ${TEST_USER}`,
  ]);
  await seedSqlServerDatabase(port, 'shop', seedStatements(SQLSERVER_SEED));
}

export const SEEDERS = { cockroachdb: seedCockroach, yugabytedb: seedYugabyte, tidb: seedTidb, sqlserver: seedSqlServer };
