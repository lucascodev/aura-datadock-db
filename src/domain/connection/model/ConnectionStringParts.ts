import type { TlsMode } from './ConnectionTls';

export interface ConnectionStringParts {
  readonly host: string;
  readonly port?: string;
  readonly user?: string;
  readonly password?: string;
  readonly database?: string;
  readonly tlsMode?: TlsMode;
}
