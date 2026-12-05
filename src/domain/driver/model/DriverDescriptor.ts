import type { DocumentDriverDescriptor } from './DocumentDriverDescriptor';
import type { SearchDriverDescriptor } from './SearchDriverDescriptor';
import type { SqlDriverDescriptor } from './SqlDriverDescriptor';

export type DriverDescriptor = SqlDriverDescriptor | DocumentDriverDescriptor | SearchDriverDescriptor;
