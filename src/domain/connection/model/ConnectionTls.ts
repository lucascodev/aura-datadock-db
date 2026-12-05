export type TlsMode = 'off' | 'required' | 'verified';

export interface ConnectionTls {
  readonly mode: TlsMode;
  readonly caFile?: string;
  /** Certificate and key the client presents to a server that asks for one (mutual TLS). */
  readonly certFile?: string;
  readonly keyFile?: string;
  readonly serverName?: string;
}
