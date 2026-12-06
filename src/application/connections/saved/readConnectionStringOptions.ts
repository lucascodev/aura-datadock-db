import type { DriverConnectionOption } from '../../../domain/driver/traits/model/DriverConnectionOption';

// Settings only the driver has come as parameters of the same name, as ?warehouse=COMPUTE_WH, in any case.
export function readConnectionStringOptions(url: URL, declared: readonly DriverConnectionOption[]): Readonly<Record<string, string>> | undefined {
  const parameters = new Map([...url.searchParams].map(([name, value]) => [name.toLowerCase(), value]));
  const found = declared.map(({ name }) => [name, parameters.get(name.toLowerCase()) ?? ''] as const).filter(([, value]) => value.length > 0);
  return found.length > 0 ? Object.fromEntries(found) : undefined;
}
