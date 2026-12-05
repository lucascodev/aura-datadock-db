import { listDrivers } from '../../../drivers/catalog/listDrivers';
import type { ParsedConnectionString } from '../model/ParsedConnectionString';

// Asks each driver whether the text is in a format of its own, such as the ADO.NET strings of SQL Server.
export function readDriverConnectionString(text: string): ParsedConnectionString | undefined {
  for (const driver of listDrivers()) {
    const parts = driver.readConnectionString?.(text);
    if (parts) {
      return { ...parts, kind: driver.id, port: parts.port || String(driver.defaultPort), user: parts.user ?? '', database: parts.database ?? '' };
    }
  }
  return undefined;
}
