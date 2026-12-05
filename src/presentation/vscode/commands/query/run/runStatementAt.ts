import * as vscode from 'vscode';
import { statementAtOffset } from '../../../../../application/query/analysis/statements/statementAtOffset';
import { scanQueryStatements } from '../../../../../application/query/language/scanQueryStatements';
import type { DataDockContext } from '../../model/DataDockContext';
import { executeQuery } from './executeQuery';
import { resolveDocumentConnection } from '../../registry/resolveDocumentConnection';

export async function runStatementAt(context: DataDockContext, uri: vscode.Uri, offset: number, shouldExplain = false): Promise<void> {
  const document = await vscode.workspace.openTextDocument(uri);
  const target = await resolveDocumentConnection(context, document);
  if (!target) {
    return;
  }
  const statement = statementAtOffset(scanQueryStatements(document.getText(), target.kind), offset);
  if (statement) {
    await executeQuery(context, target, statement.text, { explains: shouldExplain });
  }
}
