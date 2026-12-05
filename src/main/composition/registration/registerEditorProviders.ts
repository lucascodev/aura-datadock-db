import * as vscode from 'vscode';
import { REDIS_LANGUAGE_ID } from '../../../drivers/dataModel/constants/redisLanguageId';
import { SEARCH_CONSOLE_LANGUAGE_ID } from '../../../drivers/dataModel/constants/searchConsoleLanguageId';
import type { EditorProviders } from '../model/EditorProviders';

const SQL_SELECTOR: vscode.DocumentSelector = { language: 'sql' };
// mongosh, console and redis-cli files; the lenses only show in the ones bound to a database that speaks them.
const QUERY_SELECTOR: vscode.DocumentSelector = [SQL_SELECTOR, { language: 'javascript' }, { language: SEARCH_CONSOLE_LANGUAGE_ID }, { language: REDIS_LANGUAGE_ID }];
const COMPLETION_TRIGGER_CHARACTER = '.';

export function registerEditorProviders(providers: EditorProviders): vscode.Disposable[] {
  return [
    vscode.languages.registerCodeLensProvider(QUERY_SELECTOR, providers.codeLenses),
    vscode.languages.registerCompletionItemProvider(SQL_SELECTOR, providers.completions, COMPLETION_TRIGGER_CHARACTER),
  ];
}
