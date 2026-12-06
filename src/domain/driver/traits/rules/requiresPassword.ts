import type { DriverAuthentication } from '../model/DriverAuthentication';

// With a private key file the password is only its passphrase, which a key may not have.
export function requiresPassword(authentication: DriverAuthentication, hasCredentialsFile: boolean): boolean {
  return authentication === 'password' || (authentication === 'passwordOrKeyFile' && !hasCredentialsFile);
}
