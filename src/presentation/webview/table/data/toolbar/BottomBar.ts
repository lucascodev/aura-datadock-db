import { createElement } from '../../../shared/dom/createElement';
import { createIconButton } from '../../../shared/dom/createIconButton';
import { l10n } from '../../../../../domain/i18n/translation/l10n';
import type { DataTabState } from '../state/DataTabState';

interface BottomBarCallbacks {
  onRefresh(): void;
  onSave(): void;
  onCancelChanges(): void;
  onPreview(): void;
  onEditCell(): void;
  onAddRow(): void;
  onDuplicateRow(): void;
  onDeleteRow(): void;
  onSetNull(): void;
  onUseDefault(): void;
  onGoTo(offset: number): void;
  onExport(): void;
  onLimitChange(limit: number): void;
}

export class BottomBar {
  readonly element: HTMLElement;
  private readonly saveButton: HTMLButtonElement;
  private readonly cancelButton: HTMLButtonElement;
  private readonly previewButton: HTMLButtonElement;
  private readonly editButton: HTMLButtonElement;
  private readonly addButton: HTMLButtonElement;
  private readonly duplicateButton: HTMLButtonElement;
  private readonly deleteButton: HTMLButtonElement;
  private readonly nullButton: HTMLButtonElement;
  private readonly defaultButton: HTMLButtonElement;
  private readonly firstButton: HTMLButtonElement;
  private readonly previousButton: HTMLButtonElement;
  private readonly nextButton: HTMLButtonElement;
  private readonly lastButton: HTMLButtonElement;
  private readonly exportButton: HTMLButtonElement;
  private readonly limitInput = createElement('input', { className: 'limit-input', title: l10n.t('Rows per page') });
  private readonly rangeLabel = createElement('span', { className: 'muted range-label' });
  private readonly statusLabel = createElement('span', { className: 'muted status-label' });

  constructor(
    private readonly state: DataTabState,
    callbacks: BottomBarCallbacks,
  ) {
    this.saveButton = createIconButton({ icon: 'check', text: l10n.t('Save'), title: l10n.t('Apply the pending changes in a transaction (Ctrl+S)'), onClick: callbacks.onSave });
    this.cancelButton = createIconButton({ icon: 'cancel', text: l10n.t('Cancel'), title: l10n.t('Discard the pending changes'), className: 'secondary', onClick: callbacks.onCancelChanges });
    this.previewButton = createButton(l10n.t('Preview SQL'), l10n.t('See the SQL of the pending changes'), callbacks.onPreview);
    this.editButton = createIconButton({ icon: 'edit', text: l10n.t('Edit'), title: l10n.t('Edit the selected cell (F2)'), className: 'secondary', onClick: callbacks.onEditCell });
    this.addButton = createIconButton({ icon: 'add', text: l10n.t('Add'), title: l10n.t('Add a new row'), className: 'secondary', onClick: callbacks.onAddRow });
    this.duplicateButton = createIconButton({ icon: 'copy', text: l10n.t('Duplicate'), title: l10n.t('Duplicate the selected rows'), className: 'secondary', onClick: callbacks.onDuplicateRow });
    this.deleteButton = createIconButton({ icon: 'remove', text: l10n.t('Delete'), title: l10n.t('Mark the selected rows for deletion (Delete)'), className: 'secondary', onClick: callbacks.onDeleteRow });
    this.nullButton = createButton('NULL', l10n.t('Set the selected cell to NULL'), callbacks.onSetNull);
    this.defaultButton = createButton(l10n.t('Default'), l10n.t('Leave the selected cell of a new row to the database default'), callbacks.onUseDefault);
    this.firstButton = createIconButton({ icon: 'chevronFirst', title: l10n.t('First page'), className: 'secondary', onClick: () => callbacks.onGoTo(0) });
    this.previousButton = createIconButton({ icon: 'chevronLeft', title: l10n.t('Previous page'), className: 'secondary', onClick: () => callbacks.onGoTo(Math.max(0, this.state.offset - this.state.limit)) });
    this.nextButton = createIconButton({ icon: 'chevronRight', title: l10n.t('Next page'), className: 'secondary', onClick: () => callbacks.onGoTo(this.state.offset + this.state.limit) });
    this.lastButton = createIconButton({ icon: 'chevronLast', title: l10n.t('Last page'), className: 'secondary', onClick: () => callbacks.onGoTo(this.state.paging.lastOffset()) });
    this.exportButton = createButton(l10n.t('Export data'), l10n.t('Export every row matching the current filters'), callbacks.onExport);

    this.limitInput.type = 'number';
    this.limitInput.min = '1';
    this.limitInput.addEventListener('change', () => callbacks.onLimitChange(Number(this.limitInput.value)));

    this.element = createElement('div', { className: 'bottom-bar' }, [
      createElement('div', { className: 'bar-group' }, [createIconButton({ icon: 'refresh', text: l10n.t('Refresh'), title: l10n.t('Read the rows again'), className: 'secondary', onClick: callbacks.onRefresh }), this.saveButton, this.cancelButton, this.previewButton]),
      createElement('div', { className: 'bar-group' }, [this.editButton, this.addButton, this.duplicateButton, this.deleteButton, this.nullButton, this.defaultButton]),
      createElement('div', { className: 'bar-group' }, [this.firstButton, this.previousButton, this.nextButton, this.lastButton]),
      createElement('div', { className: 'bar-group' }, [this.exportButton, this.limitInput, this.rangeLabel]),
      this.statusLabel,
    ]);
  }

  render(): void {
    const { state } = this;
    const pendingCount = state.changes.length;
    const isCustom = state.isCustomResult;

    setLabel(this.saveButton, pendingCount > 0 ? l10n.t('Save ({0})', pendingCount) : l10n.t('Save'));
    this.saveButton.disabled = pendingCount === 0 || state.isBusy;
    this.cancelButton.disabled = pendingCount === 0;
    this.previewButton.disabled = pendingCount === 0;
    this.editButton.disabled = !state.activeCell || !state.display.isCellEditable(state.activeCell);
    this.addButton.disabled = isCustom || !state.editability.canInsert;
    this.duplicateButton.disabled = !state.editing.canDuplicate();
    this.deleteButton.disabled = !state.editing.canDelete();
    this.nullButton.disabled = !state.display.canSetNull();
    this.defaultButton.disabled = !state.display.canUseDefault();
    this.firstButton.disabled = !state.paging.canGoPrevious();
    this.previousButton.disabled = !state.paging.canGoPrevious();
    this.nextButton.disabled = !state.paging.canGoNext();
    this.lastButton.disabled = !state.paging.canGoLast();
    this.exportButton.disabled = isCustom;
    this.limitInput.disabled = isCustom;
    if (document.activeElement !== this.limitInput) {
      this.limitInput.value = String(state.limit);
    }
    this.rangeLabel.textContent = isCustom ? '' : describeRange(state);
    this.statusLabel.textContent = state.display.rowCountLabel();
  }
}

function createButton(text: string, title: string, onClick: () => void): HTMLButtonElement {
  return createElement('button', { className: 'secondary', text, title, onClick });
}

function setLabel(button: HTMLButtonElement, text: string): void {
  const label = button.querySelector('.button-label');
  if (label) {
    label.textContent = text;
  }
}

function describeRange(state: DataTabState): string {
  const range = state.rows.length > 0 ? `${state.offset + 1}–${state.offset + state.rows.length}` : '0';
  return state.total === undefined ? range : l10n.t('{0} of {1}', range, state.total);
}
