import * as vscode from 'vscode';

const PROVIDER_ID = 'auraDataDockDb.mcp';

export function registerMcpProvider(extension: vscode.ExtensionContext): vscode.Disposable {
  const changed = new vscode.EventEmitter<void>();

  const configListener = vscode.workspace.onDidChangeConfiguration((event) => {
    if (event.affectsConfiguration('auraDataDockDb.mcp') || event.affectsConfiguration('auraDataDockDb.dockerHost')) {
      changed.fire();
    }
  });

  const provider = vscode.lm.registerMcpServerDefinitionProvider(PROVIDER_ID, {
    onDidChangeMcpServerDefinitions: changed.event,
    provideMcpServerDefinitions: () => provideServerDefinitions(extension),
  });

  return vscode.Disposable.from(provider, configListener, changed);
}

function provideServerDefinitions(extension: vscode.ExtensionContext): vscode.McpStdioServerDefinition[] {
  const config = vscode.workspace.getConfiguration('auraDataDockDb');
  if (!config.get<boolean>('mcp.enabled', false)) {
    return [];
  }
  const serverPath = vscode.Uri.joinPath(extension.extensionUri, 'dist', 'mcp-server.js').fsPath;
  return [
    new vscode.McpStdioServerDefinition(
      'Aura DataDock DB',
      process.execPath,
      [serverPath],
      {
        ELECTRON_RUN_AS_NODE: '1',
        DATADOCK_DOCKER_HOST: config.get<string>('dockerHost', ''),
        DATADOCK_DRIVERS_DIR: vscode.Uri.joinPath(extension.globalStorageUri, 'drivers').fsPath,
      },
      String(extension.extension.packageJSON.version ?? '0.0.0'),
    ),
  ];
}
