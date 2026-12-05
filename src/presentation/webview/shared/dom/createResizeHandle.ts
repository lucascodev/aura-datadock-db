import { l10n } from '../../../../domain/i18n/translation/l10n';
import { createElement } from './createElement';

interface ResizeOptions {
  /** Where the width is kept between screens. */
  readonly storageKey: string;
  readonly minWidth: number;
  /** The largest share of its container the panel may take. */
  readonly maxShare: number;
}

const KEY_STEP = 16;

// A width within the minimum and the share of the container, then kept for the next screen; undefined gives back
// the width of the stylesheet.
function setWidth(panel: HTMLElement, width: number | undefined, options: ResizeOptions): void {
  if (width === undefined) {
    panel.style.width = '';
    localStorage.removeItem(options.storageKey);
    return;
  }
  const largest = Math.max(options.minWidth, (panel.parentElement?.clientWidth ?? width) * options.maxShare);
  panel.style.width = `${Math.round(Math.min(Math.max(width, options.minWidth), largest))}px`;
  localStorage.setItem(options.storageKey, panel.style.width);
}

// The panel sits right of the divider, so dragging left widens it.
function startDragging(handle: HTMLElement, panel: HTMLElement, options: ResizeOptions, event: PointerEvent): void {
  const startX = event.clientX;
  const startWidth = panel.getBoundingClientRect().width;
  handle.setPointerCapture(event.pointerId);
  handle.classList.add('dragging');
  const move = (moveEvent: PointerEvent): void => setWidth(panel, startWidth - (moveEvent.clientX - startX), options);
  handle.addEventListener('pointermove', move);
  handle.addEventListener('pointerup', () => {
    handle.removeEventListener('pointermove', move);
    handle.classList.remove('dragging');
  }, { once: true });
}

function resizeWithKeys(panel: HTMLElement, options: ResizeOptions, event: KeyboardEvent): void {
  const step = event.key === 'ArrowLeft' ? KEY_STEP : event.key === 'ArrowRight' ? -KEY_STEP : 0;
  if (step !== 0) {
    event.preventDefault();
    setWidth(panel, panel.getBoundingClientRect().width + step, options);
  }
}

// A divider on the left edge of a panel: dragging it, or the arrow keys, change the width of the panel, and a
// double click gives back the width of the stylesheet.
export function createResizeHandle(panel: HTMLElement, options: ResizeOptions): HTMLElement {
  const handle = createElement('div', { className: 'resize-handle', title: l10n.t('Drag to resize; double-click to reset') });
  handle.setAttribute('role', 'separator');
  handle.setAttribute('aria-orientation', 'vertical');
  handle.tabIndex = 0;
  panel.style.width = localStorage.getItem(options.storageKey) ?? '';
  handle.addEventListener('pointerdown', (event) => startDragging(handle, panel, options, event));
  handle.addEventListener('dblclick', () => setWidth(panel, undefined, options));
  handle.addEventListener('keydown', (event) => resizeWithKeys(panel, options, event));
  return handle;
}
