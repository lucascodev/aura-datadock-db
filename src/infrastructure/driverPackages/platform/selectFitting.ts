import type { DriverPlatformGate } from '../model/DriverPlatformGate';
import type { RuntimePlatform } from '../model/RuntimePlatform';
import { fitsPlatform } from './fitsPlatform';

export function selectFitting<T extends DriverPlatformGate>(parts: readonly T[] | undefined, platform: RuntimePlatform): T[] {
  return (parts ?? []).filter((part) => fitsPlatform(part, platform));
}
