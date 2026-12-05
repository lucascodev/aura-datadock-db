import { ErrorReply } from '@redis/client';
import type { RedisConnection } from '../model/RedisConnection';
import type { RedisFlavor } from '../model/RedisFlavor';
import { toPlainReply } from '../values/toPlainReply';

interface ServerInfo {
  readonly version?: string;
  readonly databases: number;
  readonly usedDatabases: number[];
}

const DEFAULT_DATABASES = 16;
const KEYSPACE_LINE = /^db(\d+):keys=/;

// Managed services often turn CONFIG off, so the default count of databases stands in for it.
async function readDatabaseCount(connection: RedisConnection): Promise<number> {
  try {
    const reply = toPlainReply(await connection.sendCommand(['CONFIG', 'GET', 'databases'])) as Record<string, string> | string[];
    const value = Array.isArray(reply) ? reply[1] : reply.databases;
    return Number(value) || DEFAULT_DATABASES;
  } catch (error) {
    if (error instanceof ErrorReply) {
      return DEFAULT_DATABASES;
    }
    throw error;
  }
}

// The version from the server section of INFO and the databases holding keys from its keyspace section.
export async function readServerInfo(connection: RedisConnection, flavor: RedisFlavor): Promise<ServerInfo> {
  const [server, keyspace, databases] = await Promise.all([
    connection.sendCommand(['INFO', 'server']).then(String),
    connection.sendCommand(['INFO', 'keyspace']).then(String),
    readDatabaseCount(connection),
  ]);
  const version = new RegExp(`^${flavor.versionField}:(.+)$`, 'm').exec(server)?.[1]?.trim();
  const usedDatabases = keyspace.split(/\r?\n/).flatMap((line) => {
    const match = KEYSPACE_LINE.exec(line);
    return match ? [Number(match[1])] : [];
  });
  return { version, databases, usedDatabases };
}
