import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { ConnectionManager } from '../../application/connections/lifecycle/ConnectionManager';
import { describeSchema } from '../../application/schema/loading/describeSchema';
import { classifyQueryText } from '../../application/query/language/classifyQueryText';
import { formatValue } from '../../application/format/text/formatValue';
import { uniqueColumnNames } from '../../application/format/text/uniqueColumnNames';
import { scanQueryStatements } from '../../application/query/language/scanQueryStatements';
import { type ConnectionTarget } from '../../domain/connection/model/ConnectionTarget';
import { isReachable } from '../../domain/connection/rules/isReachable';
import { isMissingPassword } from '../../application/connections/readiness/isMissingPassword';
import { ContainerDiscovery } from '../../infrastructure/docker/discovery/ContainerDiscovery';
import { DockerClient } from '../../infrastructure/docker/client/DockerClient';
import { resolveDockerEndpoint } from '../../infrastructure/docker/client/resolveDockerEndpoint';
import { openAdapter } from '../../infrastructure/ssh/tunnel/openAdapter';
import { DriverPackages } from '../../application/driverPackages/loading/DriverPackages';
import type { AdapterContext } from '../../domain/database/model/AdapterContext';
import { DEFAULT_DRIVER_REGISTRY } from '../../infrastructure/driverPackages/constants/defaultDriverRegistry';
import { FileDriverPackageStore } from '../../infrastructure/driverPackages/store/FileDriverPackageStore';

const MAX_ROWS = Number(process.env.DATADOCK_MAX_ROWS ?? 200);
const MAX_RESPONSE_CHARS = 60_000;

// Nobody can be asked to agree to a download here, so only drivers already downloaded in VS Code are loaded.
const adapterContext: AdapterContext = {
  driverPackages: new DriverPackages(new FileDriverPackageStore({ root: process.env.DATADOCK_DRIVERS_DIR ?? '', readRegistry: () => DEFAULT_DRIVER_REGISTRY })),
};
const docker = new DockerClient(resolveDockerEndpoint(process.env.DATADOCK_DOCKER_HOST));
const connections = new ConnectionManager(
  [new ContainerDiscovery(docker)],
  { get: async () => undefined },
  { readOnly: () => true, openAdapter: (target) => openAdapter(target, adapterContext) },
);

const server = new McpServer({ name: 'aura-datadock-db', version: '0.3.0' });

server.registerTool(
  'list_databases',
  {
    description: 'Lists databases running in local Docker containers (Postgres, MySQL, SQL Server, MongoDB and others) and whether they can be queried.',
    inputSchema: {},
  },
  async () => {
    const targets = await connections.refresh();
    const dockerError = connections.getSourceError('docker');
    if (dockerError) {
      return error(`Docker is not available: ${dockerError}`);
    }
    const summary = targets.map((target) => ({
      container: target.name,
      engine: target.kind,
      image: target.detail,
      database: target.database ?? null,
      queryable: isReachable(target) && !isMissingPassword(target),
      note: !isReachable(target)
        ? 'Database port is not published to the host'
        : isMissingPassword(target)
          ? 'Password is not available from the container environment'
          : undefined,
    }));
    return text(JSON.stringify(summary, null, 2));
  },
);

server.registerTool(
  'describe_schema',
  {
    description: 'Returns tables, columns and foreign keys of a container database; for MongoDB, collections with the fields of a sample of documents; for Elasticsearch and OpenSearch, indexes with the fields of their mapping; for Redis and Valkey, the groups of keys by prefix. Use it before writing queries.',
    inputSchema: {
      container: z.string().describe('Container name from list_databases'),
      namespace: z.string().optional().describe('Schema (Postgres, SQL Server) or database (MySQL, MongoDB) to restrict the output'),
    },
  },
  async ({ container, namespace }) => {
    const target = await requireTarget(container);
    const adapter = await connections.getAdapter(target.id);
    return text(await describeSchema(adapter, { maxTables: 200, namespace }));
  },
);

server.registerTool(
  'run_query',
  {
    description: `Runs a read-only query and returns up to ${MAX_ROWS} rows as JSON: SQL (SELECT, WITH, SHOW, EXPLAIN) in the dialect of the engine, one mongosh find, aggregate, countDocuments or distinct for MongoDB, or one read request of the Dev Tools console for Elasticsearch and OpenSearch (GET, or POST to _search, _count or _sql, with its JSON body on the next lines), or one read command of redis-cli for Redis and Valkey, such as HGETALL user:1. Writes are rejected.`,
    inputSchema: {
      container: z.string().describe('Container name from list_databases'),
      sql: z.string().describe('SQL in the dialect of the container engine, one mongosh statement for MongoDB, one console request for Elasticsearch and OpenSearch, or one redis-cli command for Redis and Valkey'),
    },
  },
  async ({ container, sql }) => {
    const target = await requireTarget(container);
    const classification = classifyQueryText(sql, target.kind);
    if (classification.risk !== 'read') {
      return error(`Rejected: only read-only queries are allowed through MCP. ${classification.reasons.join('; ')}`);
    }
    if (classification.statementCount !== 1) {
      return error('Rejected: send one statement at a time.');
    }

    const [statement] = scanQueryStatements(sql, target.kind);
    const adapter = await connections.getAdapter(target.id);
    const result = await adapter.runQuery(statement.text, MAX_ROWS);
    const columns = uniqueColumnNames(result.columns);
    const rows = result.rows.map((row) =>
      Object.fromEntries(columns.map((column, index) => [column, row[index] === null ? null : formatValue(row[index])])),
    );
    const payload = JSON.stringify({ columns, rows, truncated: result.truncated }, null, 2);
    return text(payload.length > MAX_RESPONSE_CHARS ? `${payload.slice(0, MAX_RESPONSE_CHARS)}\n... output truncated` : payload);
  },
);

async function requireTarget(name: string): Promise<ConnectionTarget> {
  if (connections.getTargets().length === 0) {
    await connections.refresh();
  }
  const target = connections.findByName(name);
  if (!target) {
    throw new Error(`Container "${name}" not found. Call list_databases first.`);
  }
  return target;
}

function text(value: string) {
  return { content: [{ type: 'text' as const, text: value }] };
}

function error(message: string) {
  return { content: [{ type: 'text' as const, text: message }], isError: true };
}

async function main(): Promise<void> {
  await server.connect(new StdioServerTransport());
  console.error('Aura DataDock DB MCP server ready');
}

const shutdown = async () => {
  await connections.closeAll();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

main().catch((cause) => {
  console.error(cause);
  process.exit(1);
});
