import type { NamespaceSchema } from '../../../domain/schema/model/NamespaceSchema';

export type SchemaExportFormatId = 'ddl' | 'mermaid' | 'dbml' | 'json';

export interface SchemaExportFormat {
  readonly id: SchemaExportFormatId;
  readonly label: () => string;
  readonly extension: string;
  readonly languageId: string;
  /** Describes tables and their keys, which a database of documents does not have. */
  readonly isRelationalOnly?: boolean;
  render(schema: NamespaceSchema): string;
}
