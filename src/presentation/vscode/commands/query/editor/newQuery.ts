import type { TargetNode } from '../../model/TargetNode';
import type { DataDockContext } from '../../model/DataDockContext';
import { resolveConnection } from '../../registry/resolveConnection';
import { l10n } from '../../../../../domain/i18n/translation/l10n';
import { openBoundDocument } from './openBoundDocument';
import { describeQueryLanguage } from '../../../../../application/query/language/describeQueryLanguage';

export async function newQuery(context: DataDockContext, node?: TargetNode, initialSql = ''): Promise<void> {
  if (node) {
    context.connections.setActive(node.target.id);
  }
  const target = node?.target ?? (await resolveConnection(context));
  if (!target) {
    return;
  }

  const header = `${describeQueryLanguage(target.kind).lineComment} ${l10n.t('{0} ({1}) · Ctrl+Enter runs the selection or the statement under the cursor, Ctrl+Shift+Enter runs the file', target.name, target.kind)}\n`;
  await openBoundDocument(context, target, `${header}${initialSql}`);
}
