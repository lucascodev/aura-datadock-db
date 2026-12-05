import type { ResolvedCredentials } from '../../domain/connection/model/ResolvedCredentials';
import { readContainerSetting } from './readContainerSetting';

const SUPERUSER = 'elastic';
const SETTING_PREFIX = 'ES_SETTING_';
const DISABLED = 'false';

// The official image creates the elastic superuser with ELASTIC_PASSWORD and, unless told otherwise, answers over
// HTTPS with a certificate it signs itself. With security off it takes plain requests without credentials.
export function resolveElasticsearchCredentials(env: Readonly<Record<string, string>>): ResolvedCredentials {
  if (readContainerSetting(env, 'xpack.security.enabled', SETTING_PREFIX) === DISABLED) {
    return { user: '' };
  }
  const isPlainHttp = readContainerSetting(env, 'xpack.security.http.ssl.enabled', SETTING_PREFIX) === DISABLED;
  return { user: SUPERUSER, password: env.ELASTIC_PASSWORD, tlsMode: isPlainHttp ? undefined : 'required' };
}
