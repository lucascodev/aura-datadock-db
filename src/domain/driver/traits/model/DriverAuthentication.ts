/** How a driver signs in: with a password, with an optional one, or with a file of credentials, such as a service
 * account key, which may be left empty to use the default credentials of the machine. */
export type DriverAuthentication = 'password' | 'optional' | 'credentialsFile';
