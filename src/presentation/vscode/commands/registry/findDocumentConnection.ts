import * as vscode from 'vscode';
import type { ConnectionTarget } from '../../../../domain/connection/model/ConnectionTarget';
import { getDriver } from '../../../../drivers/catalog/getDriver';
import { SQL_LANGUAGE_ID } from '../../constants/sqlLanguageId';
import type { DataDockContext } from '../model/DataDockContext';

// A SQL file runs on its bound connection, or on the active one. mongosh files are plain JavaScript, so any other
// file runs queries only when the extension opened it for a document database.
export function findDocumentConnection(context: DataDockContext, document: vscode.TextDocument): ConnectionTarget | undefined {
  const boundKey = context.bindings.get(document.uri.toString());
  const bound = boundKey ? context.connections.findByKey(boundKey) : undefined;
  if (document.languageId !== SQL_LANGUAGE_ID) {
    return bound && getDriver(bound.kind).dataModel === 'document' ? bound : undefined;
  }
  return boundKey ? bound : context.connections.activeTarget;
}
