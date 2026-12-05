import type { ChartKindDefinition } from '../../../../../application/charts/model/config/ChartKindDefinition';
import type { ChartKind } from '../../../../../application/charts/model/config/ChartKind';
import { l10n } from '../../../../../domain/i18n/translation/l10n';
import { createElement } from '../../../shared/dom/createElement';
import { createIcon } from '../../../shared/dom/createIcon';
import { CHART_KIND_ICONS } from '../constants/chartKindIcons';

// A grid of icon buttons instead of a list, so every kind of chart is visible at once.
export function createKindPicker(kinds: readonly ChartKindDefinition[], current: ChartKind, onChange: (kind: ChartKind) => void): HTMLElement {
  const buttons = kinds.map((kind) => {
    const button = createElement('button', { className: kind.id === current ? 'kind active' : 'kind', title: kind.label(), onClick: () => onChange(kind.id) }, [
      createIcon(CHART_KIND_ICONS[kind.id]),
      createElement('span', { text: kind.label() }),
    ]);
    button.setAttribute('aria-pressed', String(kind.id === current));
    return button;
  });
  const picker = createElement('div', { className: 'kind-picker' }, buttons);
  picker.setAttribute('role', 'group');
  picker.setAttribute('aria-label', l10n.t('Chart'));
  return createElement('div', { className: 'chart-field stacked' }, [createElement('span', { className: 'chart-field-label', text: l10n.t('Chart') }), picker]);
}
