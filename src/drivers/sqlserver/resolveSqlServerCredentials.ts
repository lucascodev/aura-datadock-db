import type { ResolvedCredentials } from '../../domain/connection/model/ResolvedCredentials';

// The official images only create the system administrator.
const SQLSERVER_ADMIN = 'sa';

export function resolveSqlServerCredentials(env: Readonly<Record<string, string>>): ResolvedCredentials {
  return { user: SQLSERVER_ADMIN, password: env.MSSQL_SA_PASSWORD ?? env.SA_PASSWORD };
}
