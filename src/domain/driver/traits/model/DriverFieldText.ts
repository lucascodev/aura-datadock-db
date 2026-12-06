/** What a field of the connection form says for a driver, when it means something of its own there. */
export interface DriverFieldText {
  readonly label: () => string;
  readonly hint: () => string;
}
