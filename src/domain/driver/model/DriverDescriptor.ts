import type { DriverAuthentication } from './DriverAuthentication';
import type { DriverCapabilities } from './DriverCapabilities';
import type { DriverCategory } from './DriverCategory';
import type { DriverId } from './DriverId';
import type { ConnectionStringParts } from '../../connection/model/ConnectionStringParts';
import type { ResolvedCredentials } from '../../connection/model/ResolvedCredentials';
import type { SqlDialect } from '../../dialect/model/SqlDialect';

interface DriverDockerSupport {
  readonly imagePatterns: readonly RegExp[];
  resolveCredentials(env: Readonly<Record<string, string>>): ResolvedCredentials;
}

export interface DriverDescriptor {
  readonly id: DriverId;
  readonly label: string;
  /** Two letters shown in place of a logo when choosing the driver. */
  readonly monogram: string;
  readonly category: DriverCategory;
  readonly defaultPort: number;
  readonly connectionSchemes: readonly string[];
  readonly defaultNamespace?: string;
  readonly isConnectionScopedToDatabase?: boolean;
  readonly dialect: SqlDialect;
  readonly capabilities: DriverCapabilities;
  readonly authentication: DriverAuthentication;
  readonly docker?: DriverDockerSupport;
  /** Reads a connection string written in a format of its own, which is not a URL. */
  readonly readConnectionString?: (text: string) => ConnectionStringParts | undefined;
}
