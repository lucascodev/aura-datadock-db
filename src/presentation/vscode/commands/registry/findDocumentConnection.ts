import * as vscode from 'vscode';
import type { ConnectionTarget } from '../../../../domain/connection/model/ConnectionTarget';
import { describeDataModel } from '../../../../drivers/dataModel/traits/describeDataModel';
import { SQL_LANGUAGE_ID } from '../../constants/sqlLanguageId';
import type { DataDockContext } from '../model/DataDockContext';

// A SQL file runs on its bound connection, or on the active one. A file in another language, such as a mongosh file
// in plain JavaScript, runs queries only when the extension opened it for a database queried in that language.
export function findDocumentConnection(context: DataDockContext, document: vscode.TextDocument): ConnectionTarget | undefined {
  const boundKey = context.bindings.get(document.uri.toString());
  const bound = boundKey ? context.connections.findByKey(boundKey) : undefined;
  if (document.languageId !== SQL_LANGUAGE_ID) {
    return bound && describeDataModel(bound.kind).editorLanguageId === document.languageId ? bound : undefined;
  }
  return boundKey ? bound : context.connections.activeTarget;
}
