import * as vscode from 'vscode';
import { describePortPublishing } from '../../../../application/connections/guidance/describePortPublishing';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import type { DataDockContext } from '../model/DataDockContext';

export async function showPortHint(context: DataDockContext, targetId: string): Promise<void> {
  const target = context.connections.getTarget(targetId);
  if (!target?.container) {
    return;
  }
  const hint = describePortPublishing(target.name, target.container);
  const copy = l10n.t('Copy');
  const open = l10n.t('Open Compose File');
  const actions = hint.composeFile ? [copy, open] : [copy];
  const choice = await vscode.window.showInformationMessage(hint.message, { modal: true, detail: hint.snippet }, ...actions);
  if (choice === copy) {
    await vscode.env.clipboard.writeText(hint.snippet);
  } else if (choice === open && hint.composeFile) {
    await vscode.window.showTextDocument(vscode.Uri.file(hint.composeFile));
  }
}
