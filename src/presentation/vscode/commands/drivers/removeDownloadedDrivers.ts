import * as vscode from 'vscode';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import type { DataDockContext } from '../model/DataDockContext';

export async function removeDownloadedDrivers(context: DataDockContext): Promise<void> {
  const remove = l10n.t('Remove');
  const answer = await vscode.window.showWarningMessage(
    l10n.t('Remove every downloaded driver?'),
    { modal: true, detail: l10n.t('Open connections are closed first. Each driver is downloaded again, after asking, the next time a connection needs it.') },
    remove,
  );
  if (answer !== remove) {
    return;
  }
  await context.connections.closeAll();
  const removal = context.driverFiles.removeAll();
  const message = removal === 'removed'
    ? l10n.t('The downloaded drivers were removed.')
    : l10n.t('A driver is still loaded, so its files are removed the next time VS Code starts.');
  void vscode.window.showInformationMessage(message);
}
