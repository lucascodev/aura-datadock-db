import { readFileSync } from 'node:fs';
import mysql from 'mysql2/promise';
import pg from 'pg';
import { Connection, Request } from 'tedious';
import { BSON, MongoClient } from 'mongodb';
import oracledb from 'oracledb';

// These images have no docker-entrypoint-initdb.d, so their seed is applied here.
const POSTGRES_SEED = 'docs/seed/postgres.sql';
const MYSQL_SEED = 'docs/seed/mysql.sql';
const SQLSERVER_SEED = 'docs/seed/sqlserver.sql';
const MONGODB_SEED = 'docs/seed/mongodb.json';
// Must match MONGO_INITDB_ROOT_* in docker-compose.test.yml.
const MONGODB_ROOT = { username: 'root', password: 'Datadock!2026' };
// Must match MSSQL_SA_PASSWORD in docker-compose.test.yml.
const SQLSERVER_ADMIN_PASSWORD = 'Datadock!2026';
// Must match ORACLE_PWD in docker-compose.test.yml.
const ORACLE_ADMIN_PASSWORD = 'Datadock2026';
const ORACLE_SERVICE = 'FREEPDB1';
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

async function seedMongo(port) {
  const client = await retryUntilReady(async () => {
    const candidate = new MongoClient(`mongodb://127.0.0.1:${port}`, { auth: MONGODB_ROOT, authSource: 'admin', directConnection: true, serverSelectionTimeoutMS: READY_INTERVAL_MS });
    await candidate.connect();
    return candidate;
  });
  try {
    await client.db('admin').command({ createUser: TEST_USER, pwd: TEST_PASSWORD, roles: ['root'] });
    const shop = client.db('shop');
    for (const [name, documents] of Object.entries(BSON.EJSON.parse(readFileSync(MONGODB_SEED, 'utf8'), { relaxed: false }))) {
      await shop.collection(name).insertMany(documents);
    }
    await shop.collection('orders').createIndex({ status: 1 }, { name: 'orders_status_idx' });
    await shop.collection('customers').createIndex({ email: 1 }, { name: 'customers_email_key', unique: true });
    await shop.createCollection('paid_orders', { viewOn: 'orders', pipeline: [{ $match: { status: 'paid' } }] });
  } finally {
    await client.close();
  }
}

// The datadock user owns its schema in the FREEPDB1 pluggable database, as an application user would.
async function seedOracle(port) {
  const connectString = `127.0.0.1:${port}/${ORACLE_SERVICE}`;
  const admin = await retryUntilReady(() => oracledb.getConnection({ user: 'system', password: ORACLE_ADMIN_PASSWORD, connectString }));
  try {
    const [[exists]] = (await admin.execute('SELECT COUNT(*) FROM all_users WHERE username = :name', ['DATADOCK'])).rows;
    if (exists === 0) {
      await admin.execute(`CREATE USER ${TEST_USER} IDENTIFIED BY ${TEST_PASSWORD} QUOTA UNLIMITED ON users`);
      await admin.execute(`GRANT CREATE SESSION, CREATE TABLE, CREATE VIEW, CREATE SEQUENCE, CREATE PROCEDURE, CREATE TRIGGER TO ${TEST_USER}`);
    }
  } finally {
    await admin.close();
  }
}

export const SEEDERS = { cockroachdb: seedCockroach, yugabytedb: seedYugabyte, tidb: seedTidb, sqlserver: seedSqlServer, mongodb: seedMongo, oracle: seedOracle };
