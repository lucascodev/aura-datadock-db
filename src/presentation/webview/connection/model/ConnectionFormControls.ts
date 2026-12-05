import type { DriverPicker } from '../driverPicker/DriverPicker';

export interface ConnectionFormControls {
  readonly heading: HTMLElement;
  readonly connectionString: HTMLInputElement;
  readonly stringStatus: HTMLElement;
  readonly driverPicker: DriverPicker;
  readonly passwordInput: HTMLInputElement;
  readonly tlsSelect: HTMLSelectElement;
  readonly readOnlyCheckbox: HTMLInputElement;
  readonly usesSshCheckbox: HTMLInputElement;
  readonly caFileRow: HTMLElement;
  /** User and password, for drivers that sign in with them. */
  readonly signInRow: HTMLElement;
  /** The file of credentials, for drivers that sign in with one. */
  readonly credentialsFileRow: HTMLElement;
  readonly clientCertificateRow: HTMLElement;
  readonly sshSection: HTMLElement;
  /** Host, port, user, password and database name, for databases reached over the network. */
  readonly networkSection: HTMLElement;
  /** The path of the database, for databases opened from a file. */
  readonly fileSection: HTMLElement;
  readonly testStatus: HTMLElement;
  readonly testButton: HTMLButtonElement;
  readonly saveButton: HTMLButtonElement;
  readonly protectionSummary: HTMLElement;
}
