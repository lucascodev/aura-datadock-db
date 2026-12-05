export interface DriverCapabilities {
  readonly rowEditing: boolean;
  readonly structureEditing: boolean;
  /** Whether the driver can present a client certificate when the server asks for one. */
  readonly clientCertificates: boolean;
}
