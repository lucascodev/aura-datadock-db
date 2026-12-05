import * as vscode from 'vscode';
import { describeQueryLanguage } from '../../../../../application/query/language/describeQueryLanguage';
import type { DriverId } from '../../../../../domain/driver/model/DriverId';
import type { DataDockContext } from '../../model/DataDockContext';

interface DocumentBinding {
  readonly key: string;
  /** Picks the language of the editor; entries saved before it was known open as SQL. */
  readonly kind?: DriverId;
}

export async function openBoundDocument(context: DataDockContext, binding: DocumentBinding, content: string): Promise<void> {
  const document = await vscode.workspace.openTextDocument({ language: describeQueryLanguage(binding.kind).editorLanguageId, content });
  context.bindings.bind(document.uri.toString(), binding.key);
  await vscode.window.showTextDocument(document);
}
