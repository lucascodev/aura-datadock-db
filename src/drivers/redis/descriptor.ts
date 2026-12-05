import { l10n } from '../../domain/i18n/translation/l10n';
import type { KeyValueDriverDescriptor } from '../../domain/driver/model/KeyValueDriverDescriptor';
import { resolveRedisCredentials } from './resolveRedisCredentials';

// The numbered databases are the namespaces, and keys are grouped by prefix. Keys are edited one by one; their
// structure is the value itself, so there is no structure to change on screens.
export const redisDriver: KeyValueDriverDescriptor = {
  dataModel: 'keyValue',
  id: 'redis',
  label: 'Redis',
  monogram: 'Rd',
  note: () => l10n.t('Keys, structures and redis-cli commands'),
  category: 'keyValue',
  defaultPort: 6379,
  connectionSchemes: ['redis', 'rediss'],
  defaultNamespace: 'db0',
  capabilities: { rowEditing: true, structureEditing: false, clientCertificates: true },
  authentication: 'optional',
  docker: {
    // "redis-stack" bundles the server with its modules; "redisinsight" is a web interface and is left out.
    imagePatterns: [/(^|\/)redis(:|$)/i, /(^|\/)redis-stack(-server)?(:|$)/i],
    resolveCredentials: resolveRedisCredentials,
  },
};
