import type { TlsMode } from './ConnectionTls';

export interface ResolvedCredentials {
  readonly user: string;
  readonly password?: string;
  readonly database?: string;
  /** Set when the settings of the container show the server answers only over TLS, as with a self-signed certificate. */
  readonly tlsMode?: TlsMode;
}
