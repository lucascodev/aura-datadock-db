import type { DriverDescriptor } from '../../../../../domain/driver/model/DriverDescriptor';

// Menus read these tokens: what the driver lets the user change, and whether its tables speak SQL.
export function schemaContextValue(kind: string, driver: Pick<DriverDescriptor, 'capabilities' | 'dataModel'>): string {
  const tokens = [
    kind,
    driver.capabilities.rowEditing ? 'editRows' : undefined,
    driver.capabilities.structureEditing ? 'editStructure' : undefined,
    driver.dataModel === 'relational' ? 'relational' : undefined,
  ];
  return tokens.filter((token) => token !== undefined).join(' ');
}
