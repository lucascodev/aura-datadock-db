import { signRs256Jwt } from '../../http/auth/signRs256Jwt';

const TOKEN_LIFETIME_SECONDS = 3600;

// The assertion a service account trades for an access token: a JWT signed with RS256 by its private key.
export function signServiceAccountJwt(email: string, privateKey: string, audience: string, scope: string, nowSeconds: number): string {
  return signRs256Jwt({ iss: email, scope, aud: audience, iat: nowSeconds, exp: nowSeconds + TOKEN_LIFETIME_SECONDS }, privateKey);
}
