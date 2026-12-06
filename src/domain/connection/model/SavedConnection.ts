import type { TlsMode } from './ConnectionTls';
import type { DriverId } from '../../driver/model/DriverId';
import type { SshSettings } from './SshSettings';

export interface SavedConnection {
  readonly id: string;
  readonly name: string;
  readonly kind: DriverId;
  readonly host: string;
  readonly port: number;
  readonly user: string;
  readonly database?: string;
  readonly tlsMode: TlsMode;
  readonly caFile?: string;
  readonly certFile?: string;
  readonly keyFile?: string;
  /** The file of credentials of a driver that signs in with one, such as the service account key of BigQuery. */
  readonly credentialsFile?: string;
  /** The settings only its driver has, by name, as the warehouse and role of Snowflake. */
  readonly options?: Readonly<Record<string, string>>;
  readonly isReadOnly: boolean;
  readonly ssh?: SshSettings;
}
