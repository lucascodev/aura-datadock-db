import type { IconName } from '../model/IconName';

// Stroke paths on a 24×24 grid, drawn with currentColor so every icon follows the theme.
export const ICON_PATHS: Readonly<Record<IconName, string>> = {
  add: 'M12 5v14M5 12h14',
  cancel: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12l5 5L20 7',
  chevronFirst: 'M17 6l-6 6 6 6M7 6v12',
  chevronLast: 'M7 6l6 6-6 6M17 6v12',
  chevronLeft: 'M15 6l-6 6 6 6',
  chevronRight: 'M9 6l6 6-6 6',
  copy: 'M9 9h11v11H9zM5 15V5a1 1 0 0 1 1-1h9',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  refresh: 'M20 12a8 8 0 1 1-2.34-5.66L20 8.6M20 3.5v5.1h-5.1',
  remove: 'M5 12h14',
  run: 'M7 4.5l12 7.5-12 7.5z',
};
