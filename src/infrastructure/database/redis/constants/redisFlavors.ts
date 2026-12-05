import type { RedisFlavor } from '../model/RedisFlavor';

export const REDIS_FLAVOR: RedisFlavor = { label: 'Redis', versionField: 'redis_version' };
// Valkey also reports redis_version, frozen at the Redis release it forked from.
export const VALKEY_FLAVOR: RedisFlavor = { label: 'Valkey', versionField: 'valkey_version' };
