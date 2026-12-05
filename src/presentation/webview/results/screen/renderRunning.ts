import type { ResultsViewState } from '../../../contracts/ResultsMessages';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import { createElement } from '../../shared/dom/createElement';
import { createIconButton } from '../../shared/dom/createIconButton';
import type { ResultsContext } from '../model/ResultsContext';

type RunningState = Extract<ResultsViewState, { phase: 'running' }>;

const TICK_MS = 100;
const SKELETON_ROWS = 6;
const SKELETON_COLUMNS = 4;

function formatElapsed(milliseconds: number): string {
  const seconds = Math.max(0, milliseconds) / 1000;
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, '0')}:${(seconds - minutes * 60).toFixed(1).padStart(4, '0')}`;
}

// The clock runs in the page and stops by itself once the next state replaces it.
function startClock(clock: HTMLElement, startedAt: number): void {
  const tick = (): void => {
    clock.textContent = formatElapsed(Date.now() - startedAt);
  };
  tick();
  const timer = window.setInterval(() => (clock.isConnected ? tick() : window.clearInterval(timer)), TICK_MS);
}

function renderSkeleton(): HTMLElement {
  const row = (className: string) => createElement('div', { className }, Array.from({ length: SKELETON_COLUMNS }, () => createElement('span', { className: 'skeleton' })));
  const skeleton = createElement('div', { className: 'skeleton-grid' }, [row('skeleton-row header'), ...Array.from({ length: SKELETON_ROWS }, () => row('skeleton-row'))]);
  skeleton.setAttribute('aria-hidden', 'true');
  return skeleton;
}

export function renderRunning(context: ResultsContext, state: RunningState): HTMLElement {
  const clock = createElement('span', { className: 'running-clock' });
  queueMicrotask(() => startClock(clock, state.startedAt));
  const where = [state.isRemote ? l10n.t('remote') : '', state.viaSsh ? l10n.t('through SSH') : ''].filter(Boolean).join(' · ');
  return createElement('div', { className: 'running' }, [
    createElement('div', { className: 'running-header' }, [
      createElement('span', { className: 'spinner' }),
      createElement('strong', { text: l10n.t('Running on {0}…', state.connectionName) }),
      ...(where ? [createElement('span', { className: 'pill warn', text: where })] : []),
      clock,
      createElement('span', { className: 'spacer-flex' }),
      createIconButton({ icon: 'stop', text: l10n.t('Cancel'), title: l10n.t('Cancel stops the query on the server.'), className: 'danger', onClick: () => context.host.postMessage({ type: 'cancel' }) }),
    ]),
    createElement('pre', { className: 'sql', text: state.sql }),
    renderSkeleton(),
  ]);
}
