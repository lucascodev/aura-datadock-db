import type { DriverAuthentication } from './DriverAuthentication';
import type { DriverCapabilities } from './DriverCapabilities';
import type { DriverId } from './DriverId';
import type { ResolvedCredentials } from '../../connection/model/ResolvedCredentials';
import type { SqlDialect } from '../../dialect/model/SqlDialect';

interface DriverDockerSupport {
  readonly imagePatterns: readonly RegExp[];
  resolveCredentials(env: Readonly<Record<string, string>>): ResolvedCredentials;
}

export interface DriverDescriptor {
  readonly id: DriverId;
  readonly label: string;
  readonly defaultPort: number;
  readonly connectionSchemes: readonly string[];
  readonly defaultNamespace?: string;
  readonly isConnectionScopedToDatabase?: boolean;
  readonly dialect: SqlDialect;
  readonly capabilities: DriverCapabilities;
  readonly authentication: DriverAuthentication;
  readonly docker?: DriverDockerSupport;
}
