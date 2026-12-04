import { readFileSync } from 'node:fs';
import mysql from 'mysql2/promise';
import pg from 'pg';

// These images have no docker-entrypoint-initdb.d, so the seed of the engine they speak like is applied here.
const POSTGRES_SEED = 'docs/seed/postgres.sql';
const MYSQL_SEED = 'docs/seed/mysql.sql';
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

export const SEEDERS = { cockroachdb: seedCockroach, yugabytedb: seedYugabyte, tidb: seedTidb };
