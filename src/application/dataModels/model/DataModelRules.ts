import type { ParameterizedStatement } from '../../../domain/database/model/ParameterizedStatement';
import type { DriverId } from '../../../domain/driver/model/DriverId';
import type { TableColumn } from '../../../domain/schema/model/TableColumn';
import type { TableDefinition } from '../../../domain/schema/model/TableDefinition';
import type { AiRequest } from '../../ai/ports/AiProvider';
import type { RowChange } from '../../editing/model/RowChange';
import type { TablePageQuery } from '../../editing/model/TablePageQuery';
import type { TablePageRequest, TableRowSelection } from '../../editing/model/tableFilters';
import type { QueryClassification } from '../../query/model/QueryClassification';
import type { SqlStatement } from '../../query/model/SqlStatement';

// Everything that depends on how a database stores data, so adding a way of storing data is adding one set of rules.
export interface DataModelRules {
  scanStatements(text: string, kind?: DriverId): SqlStatement[];
  classify(text: string, kind?: DriverId): QueryClassification;
  buildPrompt(kind: DriverId, schema: string, question: string): Omit<AiRequest, 'signal'>;
  buildBrowsePage(table: TableDefinition, kind: DriverId, request: TablePageRequest): TablePageQuery;
  buildBrowseSelect(table: TableDefinition, kind: DriverId, selection: TableRowSelection): ParameterizedStatement;
  buildChange(table: TableDefinition, kind: DriverId, change: RowChange): ParameterizedStatement;
  isColumnEditable(column: TableColumn, kind: DriverId): boolean;
}
