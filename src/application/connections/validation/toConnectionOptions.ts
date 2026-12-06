import type { DriverConnectionOption } from '../../../domain/driver/traits/model/DriverConnectionOption';

// Only the settings the driver declares are kept, so switching drivers in the form leaves none of another behind.
export function toConnectionOptions(declared: readonly DriverConnectionOption[], values: Readonly<Record<string, string>>): Readonly<Record<string, string>> | undefined {
  const kept = declared.map(({ name }) => [name, values[name]?.trim() ?? ''] as const).filter(([, value]) => value.length > 0);
  return kept.length > 0 ? Object.fromEntries(kept) : undefined;
}
