import * as vscode from 'vscode';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import type { DataDockContext } from '../model/DataDockContext';

// For machines without internet: the tarballs downloaded elsewhere are checked against the pinned checksums, and a
// driver is installed once every tarball it needs on this system is there.
export async function installDriverFromFile(context: DataDockContext): Promise<void> {
  const files = await vscode.window.showOpenDialog({
    canSelectMany: true,
    openLabel: l10n.t('Install'),
    filters: { [l10n.t('npm packages')]: ['tgz'] },
  });
  if (!files || files.length === 0) {
    return;
  }
  const result = await context.driverFiles.importTarballs(files.map((file) => file.fsPath));
  if (result.unknownFiles.length > 0) {
    void vscode.window.showWarningMessage(l10n.t('These files match no driver the extension knows, so they were ignored: {0}', result.unknownFiles.join(', ')));
  }
  const message = result.installed.length > 0
    ? l10n.t('Installed: {0}.', result.installed.join(', '))
    : l10n.t('No driver is complete yet. Add the other tarballs it needs on this system.');
  void vscode.window.showInformationMessage(message);
}
