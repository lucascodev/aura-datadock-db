import type { CellValue } from '../../../../domain/database/model/ParameterizedStatement';

export interface SqliteStatementRequest {
  readonly sql: string;
  readonly params: readonly CellValue[];
  readonly expectedRows?: number;
}

export type SqliteWorkerRequest =
  | { readonly id: number; readonly op: 'open'; readonly path: string; readonly isReadOnly: boolean }
  | { readonly id: number; readonly op: 'query'; readonly sql: string; readonly params: readonly CellValue[]; readonly maxRows: number }
  | { readonly id: number; readonly op: 'apply'; readonly statements: readonly SqliteStatementRequest[] }
  | { readonly id: number; readonly op: 'close' };
