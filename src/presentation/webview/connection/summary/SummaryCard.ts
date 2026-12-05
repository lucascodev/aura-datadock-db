import { getDriver } from '../../../../drivers/catalog/getDriver';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import { createElement } from '../../shared/dom/createElement';
import { createDriverMonogram } from '../driverPicker/createDriverMonogram';
import type { FormFields } from '../fields/FormFields';
import type { ConnectionFormControls } from '../model/ConnectionFormControls';
import { describeProtectionItems } from './describeProtectionItems';

// What the connection will be once saved: which server it reaches and how it is protected, kept in view on every tab.
export class SummaryCard {
  readonly element: HTMLElement;
  private readonly identity = createElement('div', { className: 'summary-identity' });
  private readonly items = createElement('div', { className: 'summary-items' });

  constructor() {
    this.element = createElement('aside', { className: 'card summary-card' }, [
      this.identity,
      this.items,
      createElement('p', { className: 'hint', text: l10n.t('The password is kept in the keychain of the operating system, never in the settings.') }),
    ]);
    this.element.setAttribute('aria-label', l10n.t('Connection'));
  }

  render(controls: ConnectionFormControls, fields: FormFields): void {
    const host = fields.readText('host');
    const port = fields.readText('port');
    this.identity.replaceChildren(
      createDriverMonogram(getDriver(controls.driverPicker.value)),
      createElement('div', { className: 'summary-name' }, [
        createElement('strong', { text: fields.readText('name') || getDriver(controls.driverPicker.value).label }),
        createElement('span', { className: 'summary-address', text: host ? `${host}${port ? `:${port}` : ''}` : '' }),
      ]),
    );
    this.items.replaceChildren(...describeProtectionItems(controls).map((item) =>
      createElement('div', { className: 'summary-item' }, [
        createElement('span', { className: `summary-dot ${item.tone}` }),
        createElement('span', { text: item.label }),
        createElement('span', { className: 'summary-value', text: item.value }),
      ]),
    ));
  }
}
