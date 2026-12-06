import type { KeyShape } from '../../database/keys/model/KeyShape';
import type { ForeignKey } from './ForeignKey';
import type { TableColumn } from './TableColumn';
import type { TableIndex } from './TableIndex';
import type { TableRef } from './TableRef';

export interface TableDefinition extends TableRef {
  readonly columns: readonly TableColumn[];
  readonly primaryKey: readonly string[];
  readonly foreignKeys: readonly ForeignKey[];
  readonly indexes: readonly TableIndex[];
  readonly viewDefinition?: string;
  /** How the keys of a group of keys are named and what they hold, for a database of keys such as Redis. */
  readonly keyShapes?: readonly KeyShape[];
}
