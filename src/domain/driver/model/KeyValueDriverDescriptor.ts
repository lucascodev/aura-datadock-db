import type { DriverDescriptorBase } from './DriverDescriptorBase';

// A key-value store such as Redis: numbered databases of keys, each holding a string or a structure, queried with the
// commands of its command line.
export interface KeyValueDriverDescriptor extends DriverDescriptorBase {
  readonly dataModel: 'keyValue';
}
