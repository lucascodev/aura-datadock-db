import type { ChartKind } from '../../../../../application/charts/model/config/ChartKind';
import type { IconName } from '../../../shared/model/IconName';

export const CHART_KIND_ICONS: Readonly<Record<ChartKind, IconName>> = {
  line: 'chartLine',
  area: 'chartArea',
  bar: 'chartBar',
  pie: 'chartPie',
  scatter: 'chartScatter',
  histogram: 'chartHistogram',
  boxplot: 'chartBox',
  heatmap: 'chartHeatmap',
  stat: 'chartNumber',
};
