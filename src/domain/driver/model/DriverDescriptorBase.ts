import type { DriverAuthentication } from '../traits/model/DriverAuthentication';
import type { DriverCapabilities } from '../traits/model/DriverCapabilities';
import type { DriverCategory } from '../traits/model/DriverCategory';
import type { DriverConnectionOption } from '../traits/model/DriverConnectionOption';
import type { DriverFieldText } from '../traits/model/DriverFieldText';
import type { DriverId } from './DriverId';
import type { ConnectionStringParts } from '../../connection/model/ConnectionStringParts';
import type { ResolvedCredentials } from '../../connection/model/ResolvedCredentials';

interface DriverDatabaseFile {
  /** Offered by the file dialog when choosing the database, without the dot. */
  readonly extensions: readonly string[];
}

interface DriverDockerSupport {
  readonly imagePatterns: readonly RegExp[];
  /** The port the server listens on inside its container, when it is not the default port, as 9050 for the BigQuery emulator. */
  readonly containerPort?: number;
  /** Reads the credentials from the environment of the container and, for images configured that way, its command. */
  resolveCredentials(env: Readonly<Record<string, string>>, command: readonly string[]): ResolvedCredentials;
}

// What every driver declares, whatever the way it stores data.
export interface DriverDescriptorBase {
  readonly id: DriverId;
  readonly label: string;
  /** Two letters shown in place of a logo when choosing the driver. */
  readonly monogram: string;
  /** One line on what the driver is for, shown under its name when choosing it. */
  readonly note: () => string;
  readonly category: DriverCategory;
  readonly defaultPort: number;
  /** The host a new connection starts with, for services reached at a fixed address such as BigQuery. */
  readonly defaultHost?: string;
  /** What the database field means for the driver, when it is not the name of a database, as the project of BigQuery. */
  readonly databaseField?: DriverFieldText;
  /** What the host means for the driver, when it is the address of an account, as for Snowflake. */
  readonly hostField?: DriverFieldText;
  /** What the password means for the driver, when it is not only a password, as an access token of Snowflake. */
  readonly passwordField?: DriverFieldText;
  /** What the credentials file is for the driver, as the private key of a user of Snowflake. */
  readonly credentialsFileField?: DriverFieldText;
  /** Settings of a connection that only this driver has, asked for under the database. */
  readonly connectionOptions?: readonly DriverConnectionOption[];
  readonly connectionSchemes: readonly string[];
  readonly defaultNamespace?: string;
  readonly isConnectionScopedToDatabase?: boolean;
  readonly capabilities: DriverCapabilities;
  /** Not yet checked against a running server, so the driver dialog marks it as a preview. */
  readonly isPreview?: boolean;
  /** Set for databases opened from a file on disk, such as SQLite: the path goes where the database name would. */
  readonly databaseFile?: DriverDatabaseFile;
  readonly authentication: DriverAuthentication;
  readonly docker?: DriverDockerSupport;
  /** Reads a connection string written in a format of its own, which is not a URL. */
  readonly readConnectionString?: (text: string) => ConnectionStringParts | undefined;
}
