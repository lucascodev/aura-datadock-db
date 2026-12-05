import * as vscode from 'vscode';
import { describeConnectionAddress } from '../../../../application/connections/display/describeConnectionAddress';
import type { ConnectionTarget } from '../../../../domain/connection/model/ConnectionTarget';
import { isReachable } from '../../../../domain/connection/rules/isReachable';
import type { DataDockContext } from '../model/DataDockContext';
import { l10n } from '../../../../domain/i18n/translation/l10n';

// The active connection, when asked to come first, is listed at the top and marked, so Enter keeps it.
export async function pickConnection(context: DataDockContext, preferActive = false): Promise<ConnectionTarget | undefined> {
  const active = preferActive ? context.connections.activeTarget : undefined;
  const reachable = context.connections.getTargets().filter(isReachable);
  const targets = active ? [...reachable.filter((target) => target.id === active.id), ...reachable.filter((target) => target.id !== active.id)] : reachable;
  if (targets.length === 0) {
    const addConnection = l10n.t('Add New Connection');
    const answer = await vscode.window.showWarningMessage(l10n.t('No connections found. Add one, or start a database container with a published port.'), addConnection);
    if (answer === addConnection) {
      await vscode.commands.executeCommand('auraDataDockDb.addConnection');
    }
    return undefined;
  }

  const picked = await vscode.window.showQuickPick(
    targets.map((target) => ({
      label: target.name,
      description: `${target.kind} · ${describeConnectionAddress(target)}${target.isRemote ? ` · ${l10n.t('remote')}` : ''}${target.id === active?.id ? ` · ${l10n.t('active')}` : ''}`,
      detail: target.detail,
      target,
    })),
    { placeHolder: l10n.t('Choose the database') },
  );
  if (picked) {
    context.connections.setActive(picked.target.id);
  }
  return picked?.target;
}
