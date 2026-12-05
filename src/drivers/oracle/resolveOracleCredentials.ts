import type { ResolvedCredentials } from '../../domain/connection/model/ResolvedCredentials';

// The official image sets the SYS, SYSTEM and PDBADMIN password from ORACLE_PWD and serves the FREEPDB1 pluggable
// database; the gvenzl images use ORACLE_PASSWORD, and APP_USER for an application user of their own.
export function resolveOracleCredentials(env: Readonly<Record<string, string>>): ResolvedCredentials {
  if (env.APP_USER && env.APP_USER_PASSWORD) {
    return { user: env.APP_USER, password: env.APP_USER_PASSWORD, database: env.ORACLE_DATABASE || 'FREEPDB1' };
  }
  return { user: 'system', password: env.ORACLE_PWD || env.ORACLE_PASSWORD, database: env.ORACLE_DATABASE || 'FREEPDB1' };
}
