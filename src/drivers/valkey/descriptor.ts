import { l10n } from '../../domain/i18n/translation/l10n';
import type { KeyValueDriverDescriptor } from '../../domain/driver/model/KeyValueDriverDescriptor';
import { redisDriver } from '../redis/descriptor';
import { resolveRedisCredentials } from '../redis/resolveRedisCredentials';

// The open source fork of Redis 7.2 by the Linux Foundation speaks the same protocol and commands.
export const valkeyDriver: KeyValueDriverDescriptor = {
  ...redisDriver,
  id: 'valkey',
  label: 'Valkey',
  monogram: 'Vk',
  note: () => l10n.t('Redis-compatible, by the Linux Foundation'),
  connectionSchemes: ['valkey', 'valkeys'],
  docker: {
    imagePatterns: [/(^|\/)valkey(:|$)/i],
    resolveCredentials: resolveRedisCredentials,
  },
};
