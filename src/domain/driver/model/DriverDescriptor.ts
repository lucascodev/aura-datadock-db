import type { DocumentDriverDescriptor } from './DocumentDriverDescriptor';
import type { SqlDriverDescriptor } from './SqlDriverDescriptor';

export type DriverDescriptor = SqlDriverDescriptor | DocumentDriverDescriptor;
