import * as vscode from 'vscode';
import type { DriverCapabilities } from '../../../../../domain/driver/model/DriverCapabilities';
import { schemaContextValue } from './schemaContextValue';

export class NamespaceNode extends vscode.TreeItem {
  constructor(
    readonly targetId: string,
    readonly namespace: string,
    capabilities: DriverCapabilities,
    isExpanded = false,
  ) {
    super(namespace, isExpanded ? vscode.TreeItemCollapsibleState.Expanded : vscode.TreeItemCollapsibleState.Collapsed);
    this.id = `namespace:${targetId}:${namespace}`;
    this.contextValue = schemaContextValue('namespace', capabilities);
    this.iconPath = new vscode.ThemeIcon('symbol-namespace');
  }
}
