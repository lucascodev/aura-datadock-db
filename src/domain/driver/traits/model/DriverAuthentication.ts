/** How a driver signs in: with a password, with an optional one, with a file of credentials, such as a service
 * account key, which may be left empty to use the default credentials of the machine, or with a user and either a
 * password, such as an access token, or a private key file, whose passphrase then goes in the password. */
export type DriverAuthentication = 'password' | 'optional' | 'credentialsFile' | 'passwordOrKeyFile';
