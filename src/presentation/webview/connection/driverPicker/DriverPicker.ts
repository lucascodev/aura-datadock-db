import type { DriverDescriptor } from '../../../../domain/driver/model/DriverDescriptor';
import type { DriverId } from '../../../../domain/driver/model/DriverId';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import { createElement } from '../../shared/dom/createElement';
import type { DriverCategoryEntry } from '../model/DriverCategoryEntry';
import type { DriverCategoryFilter } from '../model/DriverCategoryFilter';
import { createDriverMonogram } from './createDriverMonogram';
import { filterDrivers } from './filterDrivers';
import { listDriverCategories } from './listDriverCategories';

// The chosen driver as a field; choosing another opens a dialog with search, categories and a grid, like DBeaver's.
export class DriverPicker {
  readonly element: HTMLButtonElement;
  private current: DriverDescriptor;
  private category: DriverCategoryFilter = 'all';
  private readonly categories: readonly DriverCategoryEntry[];
  private readonly listeners: (() => void)[] = [];
  private readonly dialog = createElement('dialog', { className: 'driver-dialog' });
  private readonly search = createElement('input', { className: 'driver-search' });
  private readonly categoryList = createElement('div', { className: 'driver-categories' });
  private readonly grid = createElement('div', { className: 'driver-grid' });

  constructor(private readonly drivers: readonly DriverDescriptor[]) {
    this.current = drivers[0];
    this.categories = listDriverCategories(drivers);
    this.element = createElement('button', { className: 'driver-summary', onClick: () => this.open() });
    this.element.type = 'button';
    this.element.id = 'kind';
    this.buildDialog();
    document.body.append(this.dialog);
    this.renderSummary();
  }

  get value(): DriverId {
    return this.current.id;
  }

  set value(id: DriverId) {
    this.current = this.drivers.find((driver) => driver.id === id) ?? this.current;
    this.renderSummary();
  }

  onChange(listener: () => void): void {
    this.listeners.push(listener);
  }

  open(): void {
    this.search.value = '';
    this.category = 'all';
    this.renderBrowser();
    this.dialog.showModal();
    this.search.focus();
  }

  private buildDialog(): void {
    const close = createElement('button', { className: 'driver-dialog-close', text: '×', title: l10n.t('Close'), onClick: () => this.dialog.close() });
    close.type = 'button';
    this.search.type = 'search';
    this.search.placeholder = l10n.t('Search drivers');
    this.search.setAttribute('aria-label', l10n.t('Search drivers'));
    this.search.addEventListener('input', () => this.renderBrowser());
    this.search.addEventListener('keydown', (event) => this.handleSearchKey(event));
    this.dialog.setAttribute('aria-label', l10n.t('Choose a driver'));
    // A click on the backdrop lands on the dialog itself, outside its content.
    this.dialog.addEventListener('click', (event) => {
      if (event.target === this.dialog) {
        this.dialog.close();
      }
    });
    this.dialog.append(createElement('div', { className: 'driver-dialog-content' }, [
      createElement('div', { className: 'driver-dialog-header' }, [createElement('h2', { text: l10n.t('Choose a driver') }), close]),
      this.search,
      createElement('div', { className: 'driver-browser-body' }, [this.categoryList, this.grid]),
    ]));
  }

  private choose(driver: DriverDescriptor): void {
    const hasChanged = driver.id !== this.current.id;
    this.value = driver.id;
    this.dialog.close();
    this.element.focus();
    if (hasChanged) {
      this.listeners.forEach((listener) => listener());
    }
  }

  private renderSummary(): void {
    const category = this.categories.find((entry) => entry.id === this.current.category);
    this.element.replaceChildren(
      createDriverMonogram(this.current),
      createElement('span', { className: 'driver-name', text: this.current.label }),
      createElement('span', { className: 'driver-category', text: category?.label ?? '' }),
      createElement('span', { className: 'driver-change', text: l10n.t('Change') }),
    );
  }

  private renderBrowser(): void {
    const isSearching = this.search.value.trim().length > 0;
    this.categoryList.replaceChildren(...this.categories.map((entry) => this.createCategoryButton(entry, isSearching)));
    const visible = filterDrivers(this.drivers, this.search.value, this.category);
    this.grid.replaceChildren(
      ...(visible.length > 0 ? visible.map((driver) => this.createTile(driver)) : [createElement('div', { className: 'hint driver-empty', text: l10n.t('No driver matches this search.') })]),
    );
  }

  private createCategoryButton(entry: DriverCategoryEntry, isSearching: boolean): HTMLElement {
    const isActive = !isSearching && entry.id === this.category;
    const button = createElement('button', { className: `driver-category-button${isActive ? ' active' : ''}` }, [
      createElement('span', { text: entry.label }),
      createElement('span', { className: 'driver-category-count', text: String(entry.count) }),
    ]);
    button.type = 'button';
    button.setAttribute('aria-pressed', String(isActive));
    button.addEventListener('click', () => {
      this.category = entry.id;
      this.search.value = '';
      this.renderBrowser();
    });
    return button;
  }

  private createTile(driver: DriverDescriptor): HTMLElement {
    const isSelected = driver.id === this.current.id;
    const tile = createElement('button', { className: `driver-tile${isSelected ? ' selected' : ''}`, title: driver.label }, [
      createDriverMonogram(driver),
      createElement('span', { className: 'driver-tile-text' }, [
        createElement('span', { className: 'driver-tile-name' }, [
          createElement('span', { text: driver.label }),
          ...(driver.isPreview ? [createElement('span', { className: 'pill warn driver-preview', text: l10n.t('Preview'), title: l10n.t('Not yet checked against a running server') })] : []),
        ]),
        createElement('span', { className: 'driver-tile-note', text: driver.note() }),
        createElement('span', { className: 'driver-tile-port', text: driver.databaseFile ? l10n.t('file') : l10n.t('port {0}', driver.defaultPort) }),
      ]),
    ]);
    tile.type = 'button';
    tile.setAttribute('aria-pressed', String(isSelected));
    tile.addEventListener('click', () => this.choose(driver));
    return tile;
  }

  private handleSearchKey(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      const [first] = filterDrivers(this.drivers, this.search.value, this.category);
      if (first) {
        this.choose(first);
      }
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.grid.querySelector<HTMLElement>('.driver-tile')?.focus();
    }
  }
}
