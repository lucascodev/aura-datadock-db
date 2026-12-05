import * as vscode from 'vscode';
import { statementAtOffset } from '../../../../../application/query/analysis/statements/statementAtOffset';
import { scanQueryStatements } from '../../../../../application/query/language/scanQueryStatements';
import type { DataDockContext } from '../../model/DataDockContext';
import { executeQuery } from './executeQuery';
import { resolveDocumentConnection } from '../../registry/resolveDocumentConnection';
import type { DriverId } from '../../../../../domain/driver/model/DriverId';
import type { QueryRunOptions } from '../../model/QueryRunOptions';

export async function runFromEditor(context: DataDockContext, editor: vscode.TextEditor, options: QueryRunOptions = {}): Promise<void> {
  const target = await resolveDocumentConnection(context, editor.document);
  if (!target) {
    return;
  }
  const sql = editor.selection.isEmpty ? statementUnderCursor(editor, target.kind) : editor.document.getText(editor.selection).trim();
  if (sql) {
    await executeQuery(context, target, sql, options);
  }
}

function statementUnderCursor(editor: vscode.TextEditor, kind: DriverId): string | undefined {
  const offset = editor.document.offsetAt(editor.selection.active);
  return statementAtOffset(scanQueryStatements(editor.document.getText(), kind), offset)?.text;
}
