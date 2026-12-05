import * as vscode from 'vscode';
import type { EditorProviders } from '../model/EditorProviders';

const SQL_SELECTOR: vscode.DocumentSelector = { language: 'sql' };
// mongosh files; the lenses only show in the ones bound to a document database.
const QUERY_SELECTOR: vscode.DocumentSelector = [SQL_SELECTOR, { language: 'javascript' }];
const COMPLETION_TRIGGER_CHARACTER = '.';

export function registerEditorProviders(providers: EditorProviders): vscode.Disposable[] {
  return [
    vscode.languages.registerCodeLensProvider(QUERY_SELECTOR, providers.codeLenses),
    vscode.languages.registerCompletionItemProvider(SQL_SELECTOR, providers.completions, COMPLETION_TRIGGER_CHARACTER),
  ];
}
