import * as vscode from 'vscode';
import type { DriverDescriptor } from '../../../../../domain/driver/model/DriverDescriptor';
import { schemaContextValue } from './schemaContextValue';

export class NamespaceNode extends vscode.TreeItem {
  constructor(
    readonly targetId: string,
    readonly namespace: string,
    driver: DriverDescriptor,
    isExpanded = false,
  ) {
    super(namespace, isExpanded ? vscode.TreeItemCollapsibleState.Expanded : vscode.TreeItemCollapsibleState.Collapsed);
    this.id = `namespace:${targetId}:${namespace}`;
    this.contextValue = schemaContextValue('namespace', driver);
    this.iconPath = new vscode.ThemeIcon('symbol-namespace');
  }
}
