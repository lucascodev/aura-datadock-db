import type { DriverCapabilities } from '../../../../../domain/driver/model/DriverCapabilities';

export function schemaContextValue(kind: string, capabilities: DriverCapabilities): string {
  const tokens = [kind, capabilities.rowEditing ? 'editRows' : undefined, capabilities.structureEditing ? 'editStructure' : undefined];
  return tokens.filter((token) => token !== undefined).join(' ');
}
