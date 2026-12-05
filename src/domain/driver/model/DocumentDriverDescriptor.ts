import type { DriverDescriptorBase } from './DriverDescriptorBase';

// A database of documents queried in its own language, not SQL: no dialect, and no tables with fixed columns.
export interface DocumentDriverDescriptor extends DriverDescriptorBase {
  readonly dataModel: 'document';
}
