import type { HttpTls } from '../../http/model/HttpTls';
import type { SnowflakeAuthorization } from './SnowflakeAuthorization';
import type { SnowflakeContext } from './SnowflakeContext';

/** Where the SQL API of an account answers, how each request is signed, and what statements run in. */
export interface SnowflakeEndpoint {
  readonly baseUrl: string;
  readonly tls: HttpTls;
  readonly context: SnowflakeContext;
  readonly authorize: () => SnowflakeAuthorization;
}
