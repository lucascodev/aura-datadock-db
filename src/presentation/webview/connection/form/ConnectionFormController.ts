import { parseConnectionString } from '../../../../application/connections/saved/parseConnectionString';
import { isFileDatabase } from '../../../../drivers/connection/isFileDatabase';
import { suggestProtection } from '../../../../application/connections/guidance/suggestProtection';
import { getDriver } from '../../../../drivers/catalog/getDriver';
import { acceptsCredentialsFile } from '../../../../domain/driver/traits/rules/acceptsCredentialsFile';
import { signsInWithUser } from '../../../../domain/driver/traits/rules/signsInWithUser';
import { listDrivers } from '../../../../drivers/catalog/listDrivers';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import type { ConnectionFormHostMessage } from '../../../contracts/ConnectionFormMessages';
import { createElement } from '../../shared/dom/createElement';
import type { Tabs } from '../../shared/dom/Tabs';
import { FormFields } from '../fields/FormFields';
import { OptionFields } from '../fields/OptionFields';
import { getTextFields } from '../fields/getTextFields';
import type { ConnectionFormControls } from '../model/ConnectionFormControls';
import type { ConnectionHost } from '../model/ConnectionHost';
import type { FormTabId } from '../model/FormTabId';
import { createFormControls } from './createFormControls';
import { createTabs } from './createTabs';
import { describeProtection } from './describeProtection';
import { SummaryCard } from '../summary/SummaryCard';
import { fillForm } from './fillForm';
import { readInput } from './readInput';
import { revealFirstError } from './revealFirstError';

export class ConnectionFormController {
  private readonly fields: FormFields;
  private readonly options: OptionFields;
  private readonly controls: ConnectionFormControls;
  private readonly tabs: Tabs<FormTabId>;
  private hasChosenProtection = false;
  private readonly summary = new SummaryCard();

  constructor(
    private readonly host: ConnectionHost,
    app: HTMLElement,
  ) {
    this.fields = new FormFields((field) => host.postMessage({ type: 'chooseFile', field }));
    this.options = new OptionFields(this.fields);
    this.controls = createFormControls((type) => this.submit(type));
    this.tabs = createTabs(this.controls, this.fields, this.options.element);
    const actions = createElement('div', { className: 'actions' }, [this.controls.saveButton, this.controls.testButton, createElement('button', { className: 'secondary', text: l10n.t('Cancel'), onClick: () => host.postMessage({ type: 'cancel' }) })]);
    const form = createElement('div', { className: 'form-main' }, [this.controls.heading, this.tabs.element, actions, this.controls.testStatus]);
    app.append(createElement('div', { className: 'form-layout' }, [form, this.summary.element]));
    this.registerBehavior();
  }

  handleHostMessage(message: ConnectionFormHostMessage): void {
    const { testStatus } = this.controls;
    switch (message.type) {
      case 'init':
        this.applyInit(message);
        return;
      case 'errors':
        this.showErrors(message.errors);
        return;
      case 'testResult':
        testStatus.textContent = message.message;
        testStatus.className = `test-status ${message.isSuccess ? 'success' : 'failure'}`;
        this.setBusy(false);
        return;
      case 'fileChosen':
        this.fields.setText(message.field, message.path);
        this.summary.render(this.controls, this.fields);
        return;
    }
  }

  private registerBehavior(): void {
    const { connectionString, driverPicker, usesSshCheckbox, tlsSelect, readOnlyCheckbox } = this.controls;
    connectionString.addEventListener('change', () => this.fillFromConnectionString());
    driverPicker.onChange(() => {
      this.suggestDefaults();
      this.updateVisibility();
    });
    this.fields.listenToInput('host', () => this.applySuggestedProtection());
    this.fields.listenToInput('name', () => this.summary.render(this.controls, this.fields));
    this.fields.listenToInput('port', () => this.summary.render(this.controls, this.fields));
    this.fields.listenToInput('databaseFile', () => this.summary.render(this.controls, this.fields));
    usesSshCheckbox.addEventListener('change', () => {
      this.applySuggestedProtection();
      this.updateVisibility();
    });
    for (const control of [tlsSelect, readOnlyCheckbox]) {
      control.addEventListener('change', () => {
        this.hasChosenProtection = true;
        this.updateVisibility();
      });
    }
  }

  // A port or host left as some driver's default follows the driver chosen; one typed by the user stays.
  private suggestDefaults(): void {
    const driver = getDriver(this.controls.driverPicker.value);
    const port = this.fields.readText('port');
    if (!port || listDrivers().some((candidate) => candidate.defaultPort === Number(port))) {
      this.fields.setText('port', String(driver.defaultPort));
    }
    const host = this.fields.readText('host');
    if (!host || listDrivers().some((candidate) => candidate.defaultHost === host)) {
      this.fields.setText('host', driver.defaultHost ?? '');
    }
  }

  private showErrors(errors: Extract<ConnectionFormHostMessage, { type: 'errors' }>['errors']): void {
    this.fields.showErrors(errors);
    revealFirstError(this.tabs, errors);
    if (Object.keys(errors).length > 0) {
      this.setBusy(false);
      this.controls.testStatus.textContent = '';
    }
  }

  private applyInit(message: Extract<ConnectionFormHostMessage, { type: 'init' }>): void {
    const { isEditing } = message;
    const { heading, passwordInput } = this.controls;
    heading.textContent = isEditing ? l10n.t('Edit Connection') : l10n.t('Add New Connection');
    passwordInput.placeholder = isEditing && message.hasPassword ? l10n.t('Leave empty to keep the current password') : '';
    this.hasChosenProtection = isEditing;
    if (message.input) {
      fillForm(this.controls, this.fields, message.input);
      this.options.fill(message.input.options);
    } else {
      this.suggestDefaults();
      this.applySuggestedProtection();
    }
    this.updateVisibility();
  }

  private fillFromConnectionString(): void {
    const { connectionString, stringStatus, driverPicker, passwordInput, tlsSelect } = this.controls;
    const parsed = parseConnectionString(connectionString.value);
    if (!parsed) {
      stringStatus.textContent = connectionString.value.trim() ? l10n.t('This does not look like a connection string of a supported database.') : '';
      return;
    }
    driverPicker.value = parsed.kind;
    this.fields.setText('host', parsed.host);
    this.fields.setText('port', parsed.port);
    this.fields.setText('user', parsed.user);
    this.fields.setText('database', parsed.database);
    this.fields.setText('databaseFile', parsed.database);
    if (parsed.password) {
      passwordInput.value = parsed.password;
    }
    this.options.fill(parsed.options ?? {});
    this.applySuggestedProtection();
    if (parsed.tlsMode) {
      tlsSelect.value = parsed.tlsMode;
    }
    connectionString.value = '';
    stringStatus.textContent = l10n.t('Fields filled in. Review them below.');
    this.updateVisibility();
  }

  private applySuggestedProtection(): void {
    if (this.hasChosenProtection) {
      return;
    }
    const { tlsSelect, readOnlyCheckbox, usesSshCheckbox } = this.controls;
    const suggestion = suggestProtection(this.fields.readText('host'), usesSshCheckbox.checked);
    tlsSelect.value = suggestion.tlsMode;
    readOnlyCheckbox.checked = suggestion.isReadOnly;
    this.updateVisibility();
  }

  private updateVisibility(): void {
    const { caFileRow, clientCertificateRow, sshSection, tlsSelect, usesSshCheckbox, protectionSummary, driverPicker } = this.controls;
    this.showConnectionKind(isFileDatabase(driverPicker.value));
    this.showSignIn();
    caFileRow.hidden = tlsSelect.value !== 'verified';
    clientCertificateRow.hidden = tlsSelect.value === 'off' || !getDriver(driverPicker.value).capabilities.clientCertificates;
    sshSection.hidden = !usesSshCheckbox.checked;
    this.tabs.setBadge('ssh', usesSshCheckbox.checked ? 'on' : '');
    protectionSummary.textContent = describeProtection(this.controls);
    this.summary.render(this.controls, this.fields);
  }

  // A file database has no server: no host, port, user or password, no TLS and no tunnel.
  private showConnectionKind(isFile: boolean): void {
    const { networkSection, fileSection, tlsSelect, usesSshCheckbox } = this.controls;
    networkSection.hidden = isFile;
    fileSection.hidden = !isFile;
    tlsSelect.closest('.field')?.toggleAttribute('hidden', isFile);
    this.tabs.setHidden('ssh', isFile);
    if (isFile) {
      usesSshCheckbox.checked = false;
      tlsSelect.value = 'off';
    }
  }

  // A driver that signs in with a file of credentials asks for it in place of a user and password, and some drivers
  // take either; fields that mean something of their own for the driver say so, and its own settings are asked for.
  private showSignIn(): void {
    const driver = getDriver(this.controls.driverPicker.value);
    this.controls.signInRow.hidden = !signsInWithUser(driver.authentication);
    this.controls.credentialsFileRow.hidden = !acceptsCredentialsFile(driver.authentication);
    const texts = getTextFields();
    this.fields.describeField('host', driver.hostField?.label() ?? texts.host.label, driver.hostField?.hint() ?? texts.host.hint);
    this.fields.describeField('database', driver.databaseField?.label() ?? texts.database.label, driver.databaseField?.hint() ?? texts.database.hint);
    this.fields.describeField('credentialsFile', driver.credentialsFileField?.label() ?? texts.credentialsFile.label, driver.credentialsFileField?.hint() ?? texts.credentialsFile.hint);
    this.fields.describeField('password', driver.passwordField?.label() ?? l10n.t('Password'), driver.passwordField?.hint());
    this.options.show(driver.connectionOptions ?? []);
  }

  private submit(type: 'save' | 'test'): void {
    const { testStatus, passwordInput } = this.controls;
    this.setBusy(true);
    this.fields.showErrors({});
    this.tabs.markErrors(new Set());
    testStatus.textContent = type === 'test' ? l10n.t('Testing…') : '';
    testStatus.className = 'test-status';
    this.host.postMessage({ type, input: readInput(this.controls, this.fields, this.options.read()), password: passwordInput.value });
  }

  private setBusy(isBusy: boolean): void {
    this.controls.saveButton.disabled = isBusy;
    this.controls.testButton.disabled = isBusy;
  }
}
