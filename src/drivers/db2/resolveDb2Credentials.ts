import type { ResolvedCredentials } from '../../domain/connection/model/ResolvedCredentials';

const DEFAULT_INSTANCE = 'db2inst1';

// The Db2 Community image takes the instance user in DB2INSTANCE, its password in DB2INST1_PASSWORD and the database
// it creates in DBNAME.
export function resolveDb2Credentials(env: Readonly<Record<string, string>>): ResolvedCredentials {
  return { user: env.DB2INSTANCE || DEFAULT_INSTANCE, password: env.DB2INST1_PASSWORD, database: env.DBNAME || undefined };
}
