import type { ResolvedCredentials } from '../../domain/connection/model/ResolvedCredentials';

const ADMIN_USER = 'admin';
const DISABLED_SECURITY = 'true';

// The official image creates the admin user with OPENSEARCH_INITIAL_ADMIN_PASSWORD and answers over HTTPS with its
// demo certificates. With the security plugin turned off it takes plain requests without credentials.
export function resolveOpenSearchCredentials(env: Readonly<Record<string, string>>): ResolvedCredentials {
  if (env.DISABLE_SECURITY_PLUGIN === DISABLED_SECURITY || env['plugins.security.disabled'] === DISABLED_SECURITY) {
    return { user: '' };
  }
  return { user: ADMIN_USER, password: env.OPENSEARCH_INITIAL_ADMIN_PASSWORD, tlsMode: 'required' };
}
