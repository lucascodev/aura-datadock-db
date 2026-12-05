import { createElement } from './createElement';
import { createIcon } from './createIcon';
import type { IconName } from '../model/IconName';

interface IconButtonOptions {
  readonly icon: IconName;
  readonly text?: string;
  readonly title: string;
  readonly className?: string;
  readonly onClick: () => void;
}

// Without text the button shows the icon alone and takes its accessible name from the title.
export function createIconButton(options: IconButtonOptions): HTMLButtonElement {
  const label = options.text === undefined ? [] : [createElement('span', { className: 'button-label', text: options.text })];
  const className = [options.className, options.text === undefined ? 'icon-only' : ''].filter(Boolean).join(' ');
  const button = createElement('button', { className, title: options.title, onClick: options.onClick }, [createIcon(options.icon), ...label]);
  if (options.text === undefined) {
    button.setAttribute('aria-label', options.title);
  }
  return button;
}
