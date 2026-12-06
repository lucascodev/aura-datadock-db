import type { TlsMode } from '../../../domain/connection/model/ConnectionTls';
import type { DriverId } from '../../../domain/driver/model/DriverId';

export interface ParsedConnectionString {
  readonly kind: DriverId;
  readonly host: string;
  readonly port: string;
  readonly user: string;
  readonly password?: string;
  readonly database: string;
  readonly tlsMode?: TlsMode;
  readonly options?: Readonly<Record<string, string>>;
}
