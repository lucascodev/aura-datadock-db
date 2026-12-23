import type { TableHeaderView } from '../../../contracts/TableEditorMessages';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import { createElement } from '../../shared/dom/createElement';
import { describeAccessMode } from './describeAccessMode';

function describeKind(kind: TableHeaderView['kind']): string {
  switch (kind) {
    case 'table':
      return l10n.t('Table');
    case 'view':
      return l10n.t('view');
    case 'collection':
      return l10n.t('Collection');
    case 'index':
      return l10n.t('Index');
    case 'keys':
      return l10n.t('Keys');
  }
}

// Where the table lives, what it is and whether it can be changed, with the tabs of the screen beside it.
export class TableHeader {
  readonly element: HTMLElement;
  private readonly path = createElement('span', { className: 'table-path muted' });
  private readonly title = createElement('h1', { className: 'table-title' });
  private readonly kind = createElement('span', { className: 'pill' });
  private readonly rows = createElement('span', { className: 'pill' });
  private readonly engine = createElement('span', { className: 'pill' });
  private readonly mode = createElement('span', { className: 'pill' });
  private driverLabel = '';

  constructor() {
    this.rows.hidden = true;
    const facts = createElement('div', { className: 'table-facts' }, [this.title, this.kind, this.rows, this.engine, this.mode]);
    this.element = createElement('header', { className: 'table-header' }, [createElement('div', { className: 'table-identity' }, [this.path, facts])]);
  }

  attachTabs(tabList: HTMLElement): void {
    tabList.classList.add('segmented');
    this.element.append(tabList);
  }

  render(tableName: string, header: TableHeaderView): void {
    this.driverLabel = header.driverLabel;
    this.path.textContent = `${header.connectionName} / ${header.namespace}`;
    this.title.textContent = tableName;
    this.kind.textContent = describeKind(header.kind);
    this.engine.textContent = header.driverLabel;
    const accessMode = describeAccessMode(header);
    this.mode.textContent = accessMode.label;
    this.mode.className = `pill ${accessMode.tone}`;
  }

  setRowCount(total: number): void {
    this.rows.hidden = false;
    this.rows.textContent = l10n.t('{0} rows', total.toLocaleString(document.documentElement.lang || undefined));
  }

  setServerVersion(version: string): void {
    this.engine.textContent = `${this.driverLabel} ${version}`;
  }
}
