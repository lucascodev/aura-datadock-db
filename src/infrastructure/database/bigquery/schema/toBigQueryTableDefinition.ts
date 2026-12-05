import type { TableDefinition } from '../../../../domain/schema/model/TableDefinition';
import type { BigQueryTable } from '../model/BigQueryTable';
import { toBigQueryTypeName } from '../values/toBigQueryTypeName';
import { VIEW_TYPES } from '../constants/viewTypes';


// Keys are kept by BigQuery as information, not enforced; they still name the rows and draw the diagram.
export function toBigQueryTableDefinition(dataset: string, table: BigQueryTable): TableDefinition {
  const primaryKey = table.tableConstraints?.primaryKey?.columns ?? [];
  return {
    namespace: dataset,
    name: table.tableReference.tableId,
    kind: VIEW_TYPES.has(table.type ?? '') ? 'view' : 'table',
    columns: (table.schema?.fields ?? []).map((field) => ({ name: field.name, dataType: toBigQueryTypeName(field), nullable: field.mode !== 'REQUIRED', isPrimaryKey: primaryKey.includes(field.name) })),
    primaryKey,
    foreignKeys: (table.tableConstraints?.foreignKeys ?? []).map((key, index) => ({
      name: key.name ?? `${table.tableReference.tableId}_fk${index + 1}`,
      columns: key.columnReferences.map((reference) => reference.referencingColumn),
      referencedNamespace: key.referencedTable.datasetId,
      referencedTable: key.referencedTable.tableId,
      referencedColumns: key.columnReferences.map((reference) => reference.referencedColumn),
    })),
    indexes: [],
    viewDefinition: table.view?.query ?? table.materializedView?.query,
  };
}
