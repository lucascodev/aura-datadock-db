import { DOCUMENT_ID_FIELD } from '../../../domain/database/constants/documentIdField';
import type { TableColumn } from '../../../domain/schema/model/TableColumn';
import { buildTextToMongoshPrompt } from '../../ai/prompts/buildTextToMongoshPrompt';
import { buildDocumentChange } from '../../editing/documents/buildDocumentChange';
import { buildDocumentPageQuery } from '../../editing/documents/buildDocumentPageQuery';
import { buildDocumentSelect } from '../../editing/documents/buildDocumentSelect';
import { classifyMongosh } from '../../query/mongosh/classification/classifyMongosh';
import { scanMongoshStatements } from '../../query/mongosh/statements/scanMongoshStatements';
import type { DataModelRules } from '../model/DataModelRules';

// A document keeps its _id for life, and binary fields cannot be typed as text; the other fields take any value.
const BINARY_DOCUMENT_TYPE = 'binData';

function isDocumentFieldEditable(column: TableColumn): boolean {
  return column.name !== DOCUMENT_ID_FIELD && column.dataType !== BINARY_DOCUMENT_TYPE;
}

// Collections are queried in mongosh, read by the extension, and changed with document commands.
export function documentRules(): DataModelRules {
  return {
    scanStatements: (text) => scanMongoshStatements(text),
    classify: (text) => classifyMongosh(text),
    buildPrompt: (_kind, schema, question) => buildTextToMongoshPrompt(schema, question),
    buildBrowsePage: (table, _kind, request) => buildDocumentPageQuery(table, request),
    buildBrowseSelect: (table, _kind, selection) => buildDocumentSelect(table, selection),
    buildChange: (table, _kind, change) => buildDocumentChange(table, change),
    isColumnEditable: (column) => isDocumentFieldEditable(column),
  };
}
