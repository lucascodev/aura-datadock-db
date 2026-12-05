import type { DriverCapabilities } from '../../domain/driver/traits/model/DriverCapabilities';

// For databases that are read through SQL but whose writes do not fit the editor: no transactions around a save,
// or tables that change by streaming instead of by row.
export const browsingCapabilities: DriverCapabilities = {
  rowEditing: false,
  structureEditing: false,
  clientCertificates: true,
};
