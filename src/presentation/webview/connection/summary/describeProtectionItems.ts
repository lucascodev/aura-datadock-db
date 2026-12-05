import type { TlsMode } from '../../../../domain/connection/model/ConnectionTls';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import type { ConnectionFormControls } from '../model/ConnectionFormControls';
import type { ProtectionItem } from '../model/ProtectionItem';
import { getTlsSummary } from '../options/getTlsSummary';

export function describeProtectionItems({ readOnlyCheckbox, tlsSelect, usesSshCheckbox }: ConnectionFormControls): ProtectionItem[] {
  const tls = tlsSelect.value as TlsMode;
  return [
    { label: l10n.t('Writes'), value: readOnlyCheckbox.checked ? l10n.t('Read-only') : l10n.t('Writes allowed'), tone: readOnlyCheckbox.checked ? 'warn' : 'ok' },
    { label: l10n.t('TLS'), value: getTlsSummary()[tls], tone: tls === 'off' ? 'neutral' : 'ok' },
    { label: l10n.t('SSH'), value: usesSshCheckbox.checked ? l10n.t('through SSH') : l10n.t('Off'), tone: usesSshCheckbox.checked ? 'info' : 'neutral' },
  ];
}
