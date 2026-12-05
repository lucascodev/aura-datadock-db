import type { DriverId } from '../../../domain/driver/model/DriverId';
import type { TableRef } from '../../../domain/schema/model/TableRef';
import type { RowEncoder } from './RowEncoder';

export type RowExportFormatId = 'csv' | 'json' | 'ndjson' | 'markdown' | 'sql';

export interface RowExportContext {
  readonly kind: DriverId;
  readonly table?: Pick<TableRef, 'namespace' | 'name'>;
}

export interface RowExportFormat {
  readonly id: RowExportFormatId;
  readonly label: () => string;
  readonly extension: string;
  /** Written in SQL, so it means nothing for a database of documents. */
  readonly isRelationalOnly?: boolean;
  createEncoder(context: RowExportContext): RowEncoder;
}
