import { summarizeSql } from '../../../../application/query/analysis/statements/summarizeSql';
import type { QueryRisk } from '../../../../application/query/model/QueryClassification';
import type { ResultSetView } from '../../../contracts/ResultsMessages';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import { createElement } from '../../shared/dom/createElement';
import { createIcon } from '../../shared/dom/createIcon';

const SQL_PREVIEW_CHARACTERS = 160;

function describeRisk(risk: QueryRisk): string {
  switch (risk) {
    case 'read':
      return l10n.t('read');
    case 'write':
      return l10n.t('write');
    case 'destructive':
      return l10n.t('destructive');
  }
}

function renderStatus(result: ResultSetView): HTMLElement {
  if (result.status === 'error') {
    return createElement('span', { className: 'pill error' }, [createIcon('cancel'), createElement('span', { text: l10n.t('Failed') })]);
  }
  if (result.status === 'rows' && result.plan) {
    return createElement('span', { className: 'pill info' }, [createIcon('chartBar'), createElement('span', { text: l10n.t('Plan') })]);
  }
  const text = result.status === 'rows' ? l10n.t('{0} rows', result.rows.length) : l10n.t('{0} row(s) affected', result.affectedRows);
  return createElement('span', { className: 'pill ok' }, [createIcon('check'), createElement('span', { text })]);
}

function describeMeta(result: ResultSetView): string {
  const duration = l10n.t('{0} ms', result.durationMs);
  return result.status !== 'error' && result.risk ? `${duration} · ${describeRisk(result.risk)}` : duration;
}

// Status, time, kind of statement and its SQL on one line, with room at the end for the view switch.
export function renderResultHeader(result: ResultSetView, trailing: readonly HTMLElement[] = []): HTMLElement {
  const sql = createElement('code', { className: 'result-sql', text: summarizeSql(result.sql, SQL_PREVIEW_CHARACTERS), title: result.sql });
  return createElement('div', { className: 'result-header' }, [
    renderStatus(result),
    createElement('span', { className: 'result-meta', text: describeMeta(result) }),
    sql,
    ...trailing,
  ]);
}
