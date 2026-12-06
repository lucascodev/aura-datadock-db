import type { DriverAuthentication } from '../model/DriverAuthentication';

export function acceptsCredentialsFile(authentication: DriverAuthentication): boolean {
  return authentication === 'credentialsFile' || authentication === 'passwordOrKeyFile';
}
