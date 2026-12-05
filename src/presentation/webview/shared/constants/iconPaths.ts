import type { IconName } from '../model/IconName';

// Stroke paths on a 24×24 grid, drawn with currentColor so every icon follows the theme.
export const ICON_PATHS: Readonly<Record<IconName, string>> = {
  add: 'M12 5v14M5 12h14',
  cancel: 'M6 6l12 12M18 6L6 18',
  chartArea: 'M3 17l6-6 4 4 8-8v13H3z',
  chartBar: 'M5 20V11M11 20V5M17 20v-7M3 20h18',
  chartBox: 'M8 7h8v10H8zM8 12h8M12 3v4M12 17v4',
  chartHeatmap: 'M4 4h5v5H4zM10 4h5v5h-5zM16 4h4v5h-4zM4 10h5v5H4zM10 10h5v5h-5zM16 10h4v5h-4zM4 16h5v4H4zM10 16h5v4h-5z',
  chartHistogram: 'M4 20v-7h4v7M8 20V6h4v14M12 20V9h4v11M16 20v-4h4v4',
  chartLine: 'M3 17l6-6 4 4 8-8',
  chartNumber: 'M5 9h14M5 15h14M10 4L8 20M16 4l-2 16',
  chartPie: 'M12 3v9h9A9 9 0 1 1 12 3zM15 3.5A9 9 0 0 1 20.5 9H15z',
  chartScatter: 'M6 17h.01M9 11h.01M13 15h.01M16 7h.01M19 12h.01',
  check: 'M5 12l5 5L20 7',
  chevronFirst: 'M17 6l-6 6 6 6M7 6v12',
  chevronLast: 'M7 6l6 6-6 6M17 6v12',
  chevronLeft: 'M15 6l-6 6 6 6',
  chevronRight: 'M9 6l6 6-6 6',
  copy: 'M9 9h11v11H9zM5 15V5a1 1 0 0 1 1-1h9',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  grid: 'M4 5h16v14H4zM4 10h16M4 15h16M10 5v14',
  refresh: 'M20 12a8 8 0 1 1-2.34-5.66L20 8.6M20 3.5v5.1h-5.1',
  remove: 'M5 12h14',
  run: 'M7 4.5l12 7.5-12 7.5z',
  stop: 'M7 7h10v10H7z',
};
