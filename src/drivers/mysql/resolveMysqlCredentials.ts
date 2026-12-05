import type { ResolvedCredentials } from '../../domain/connection/model/ResolvedCredentials';
import { isTruthyFlag } from '../standard/isTruthyFlag';

const DEFAULT_ROOT_USER = 'root';

// Reads the variables of the official MySQL and MariaDB images and of their Bitnami versions.
export function resolveMysqlCredentials(env: Readonly<Record<string, string>>): ResolvedCredentials {
  const database = env.MYSQL_DATABASE || env.MARIADB_DATABASE || undefined;
  const rootUser = env.MYSQL_ROOT_USER || env.MARIADB_ROOT_USER || DEFAULT_ROOT_USER;
  const rootPassword = env.MYSQL_ROOT_PASSWORD ?? env.MARIADB_ROOT_PASSWORD;
  if (rootPassword !== undefined) {
    return { user: rootUser, password: rootPassword, database };
  }

  const appUser = env.MYSQL_USER || env.MARIADB_USER;
  const appPassword = env.MYSQL_PASSWORD ?? env.MARIADB_PASSWORD;
  if (appUser) {
    return { user: appUser, password: appPassword, database };
  }

  const allowsEmptyPassword = [env.MYSQL_ALLOW_EMPTY_PASSWORD, env.MARIADB_ALLOW_EMPTY_ROOT_PASSWORD, env.ALLOW_EMPTY_PASSWORD].some(isTruthyFlag);
  return { user: rootUser, password: allowsEmptyPassword ? '' : undefined, database };
}
