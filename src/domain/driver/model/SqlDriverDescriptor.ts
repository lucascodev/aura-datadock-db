import type { DriverDescriptorBase } from './DriverDescriptorBase';
import type { SqlDialect } from '../../dialect/model/SqlDialect';

export interface SqlDriverDescriptor extends DriverDescriptorBase {
  readonly dataModel: 'relational';
  readonly dialect: SqlDialect;
}
