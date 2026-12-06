import type { DriverAuthentication } from '../model/DriverAuthentication';

// A file of credentials such as a service account key names its own account, so it needs no user.
export function signsInWithUser(authentication: DriverAuthentication): boolean {
  return authentication !== 'credentialsFile';
}
