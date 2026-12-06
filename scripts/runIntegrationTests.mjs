import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SEEDERS } from './seedIntegrationEngines.mjs';

const COMPOSE_FILE = 'docker-compose.test.yml';
const SSH_PORT = '52222';
const isWindows = process.platform === 'win32';
const OPTIONAL_ENGINE_PORTS = { cockroachdb: 56257, yugabytedb: 55434, timescaledb: 55436, tidb: 54000, sqlserver: 51433, mongodb: 57017, trino: 58080, clickhouse: 58123, oracle: 51521, db2: 56000, cassandra: 59042, scylladb: 59043, elasticsearch: 59200, opensearch: 59201, redis: 56379, valkey: 56380, bigquery: 59050 };

function readOptionalEngines() {
  const flag = process.argv.indexOf('--engines');
  const names = flag === -1 ? [] : (process.argv[flag + 1] ?? '').split(',').filter(Boolean);
  const unknown = names.filter((name) => !(name in OPTIONAL_ENGINE_PORTS));
  if (unknown.length > 0) {
    throw new Error(`Unknown engines: ${unknown.join(', ')}. Choose from ${Object.keys(OPTIONAL_ENGINE_PORTS).join(', ')}`);
  }
  return names;
}

const optionalEngines = readOptionalEngines();

function run(command, args, env = process.env) {
  return spawnSync(command, args, { stdio: 'inherit', env, shell: isWindows }).status ?? 1;
}

function runTool(command, args) {
  const result = spawnSync(command, args, { encoding: 'utf8' });
  if (result.status !== 0) {
    throw new Error(`${command} failed: ${result.error?.message ?? result.stderr}`);
  }
  return result.stdout;
}

const workDir = mkdtempSync(join(tmpdir(), 'datadock-it-'));
const keyPath = join(workDir, 'id_ed25519');
const caPath = join(workDir, 'ca.crt');
const mtlsPaths = { ca: join(workDir, 'mtls-ca.crt'), cert: join(workDir, 'client.crt'), key: join(workDir, 'client.key') };
const MTLS_FILES = [['ca.crt', mtlsPaths.ca], ['client.crt', mtlsPaths.cert], ['client.key', mtlsPaths.key]];
const knownHostsPath = join(workDir, 'known_hosts');

runTool('ssh-keygen', ['-t', 'ed25519', '-N', '', '-q', '-f', keyPath]);

const composeEnv = { ...process.env, DATADOCK_TEST_SSH_PUBLIC_KEY: readFileSync(`${keyPath}.pub`, 'utf8').trim() };
const profiles = optionalEngines.flatMap((engine) => ['--profile', engine]);
const compose = (...args) => run('docker', ['compose', '-f', COMPOSE_FILE, ...profiles, ...args], composeEnv);
const cleanUp = () => {
  if (!process.argv.includes('--keep')) {
    compose('down', '-v');
    rmSync(workDir, { recursive: true, force: true });
  }
};

const startStatus = compose('up', '-d', '--wait');
if (startStatus !== 0) {
  cleanUp();
  process.exit(startStatus);
}

let testStatus = 1;
try {
  if (compose('cp', 'postgres-tls:/certs/server.crt', caPath) !== 0) {
    throw new Error('Could not copy the test certificate');
  }
  for (const [file, path] of MTLS_FILES) {
    if (compose('cp', `postgres-mtls:/certs/${file}`, path) !== 0) {
      throw new Error(`Could not copy ${file} from postgres-mtls`);
    }
  }
  writeFileSync(knownHostsPath, runTool('ssh-keyscan', ['-p', SSH_PORT, '127.0.0.1']));
  for (const engine of optionalEngines) {
    // Engines seeded by their image, such as TimescaleDB with docker-entrypoint-initdb.d, have no seeder.
    await SEEDERS[engine]?.(OPTIONAL_ENGINE_PORTS[engine]);
  }
  const optionalPorts = Object.fromEntries(
    optionalEngines.map((engine) => [`DATADOCK_TEST_${engine.toUpperCase()}_PORT`, String(OPTIONAL_ENGINE_PORTS[engine])]),
  );

  testStatus = run('npx', ['vitest', 'run', 'test/integration', '--no-file-parallelism'], {
    ...process.env,
    DATADOCK_TEST_POSTGRES_PORT: '55432',
    DATADOCK_TEST_MYSQL_PORT: '53306',
    DATADOCK_TEST_MARIADB_PORT: '53307',
    DATADOCK_TEST_POSTGRES_TLS_PORT: '55433',
    DATADOCK_TEST_TLS_CA: caPath,
    DATADOCK_TEST_MTLS_PORT: '55435',
    DATADOCK_TEST_MTLS_CA: mtlsPaths.ca,
    DATADOCK_TEST_MTLS_CERT: mtlsPaths.cert,
    DATADOCK_TEST_MTLS_KEY: mtlsPaths.key,
    DATADOCK_TEST_SSH_PORT: SSH_PORT,
    DATADOCK_TEST_SSH_KEY: keyPath,
    DATADOCK_TEST_SSH_KNOWN_HOSTS: knownHostsPath,
    ...optionalPorts,
  });
} finally {
  cleanUp();
}
process.exit(testStatus);
