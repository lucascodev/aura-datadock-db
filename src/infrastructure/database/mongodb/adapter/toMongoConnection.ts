import { readFileSync } from 'node:fs';
import { DEFAULT_HOST } from '../../constants/defaultHost';
import type { MongoClientOptions } from 'mongodb';
import type { ConnectionTarget } from '../../../../domain/connection/model/ConnectionTarget';
import type { ConnectionTls } from '../../../../domain/connection/model/ConnectionTls';
import { APPLICATION_NAME } from '../../constants/applicationName';
import { CONNECT_TIMEOUT_MS } from '../../constants/connectTimeout';
import { readClientCertificate } from '../../tls/readClientCertificate';

// Users created by MONGO_INITDB_ROOT_* and by most hosting providers live in the admin database.
const DEFAULT_AUTH_SOURCE = 'admin';

interface MongoConnection {
  readonly uri: string;
  readonly options: MongoClientOptions;
}

// Connects straight to the given host, even when it belongs to a replica set: the host and port may be a Docker
// mapping or an SSH tunnel, which the names the members announce would not reach.
export function toMongoConnection(target: ConnectionTarget): MongoConnection {
  const host = target.host ?? DEFAULT_HOST;
  const address = host.includes(':') ? `[${host}]` : host;
  return {
    uri: target.port === undefined ? `mongodb://${address}` : `mongodb://${address}:${target.port}`,
    options: {
      appName: APPLICATION_NAME,
      directConnection: true,
      serverSelectionTimeoutMS: CONNECT_TIMEOUT_MS,
      connectTimeoutMS: CONNECT_TIMEOUT_MS,
      ...(target.user ? { auth: { username: target.user, password: target.password ?? '' }, authSource: DEFAULT_AUTH_SOURCE } : {}),
      ...toMongoTls(target.tls),
    },
  };
}

function toMongoTls(tls: ConnectionTls): MongoClientOptions {
  switch (tls.mode) {
    case 'off':
      return { tls: false };
    case 'required':
      return { tls: true, tlsAllowInvalidCertificates: true, ...readClientCertificate(tls) };
    case 'verified':
      return {
        tls: true,
        ca: tls.caFile ? readFileSync(tls.caFile, 'utf8') : undefined,
        servername: tls.serverName,
        ...readClientCertificate(tls),
      };
  }
}
