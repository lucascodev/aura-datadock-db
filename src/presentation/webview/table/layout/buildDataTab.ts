import { createElement } from '../../shared/dom/createElement';
import { createResizeHandle } from '../../shared/dom/createResizeHandle';

interface DataTabParts {
  readonly filterBar: HTMLElement;
  readonly noticeBanner: HTMLElement;
  readonly customBanner: HTMLElement;
  readonly statusLine: HTMLElement;
  readonly modeButtons: readonly HTMLElement[];
  readonly grid: HTMLElement;
  readonly textView: HTMLElement;
  readonly recordView: HTMLElement;
  readonly valuePanel: HTMLElement;
  readonly bottomBar: HTMLElement;
  readonly sqlPanel: HTMLElement;
}

// The value panel opens at the width of the stylesheet and may grow up to most of the screen.
const VALUE_PANEL_RESIZE = { storageKey: 'auraDataDockDb.valuePanelWidth', minWidth: 200, maxShare: 0.7 };

export function buildDataTab(parts: DataTabParts): HTMLElement {
  return createElement('div', { className: 'data-tab' }, [
    parts.filterBar,
    parts.noticeBanner,
    parts.customBanner,
    parts.statusLine,
    createElement('div', { className: 'data-body' }, [
      createElement('div', { className: 'mode-rail' }, parts.modeButtons),
      createElement('div', { className: 'data-content' }, [parts.grid, parts.textView, parts.recordView]),
      createResizeHandle(parts.valuePanel, VALUE_PANEL_RESIZE),
      parts.valuePanel,
    ]),
    parts.bottomBar,
    parts.sqlPanel,
  ]);
}
