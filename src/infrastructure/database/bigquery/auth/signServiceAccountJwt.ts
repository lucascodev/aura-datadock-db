import { createSign } from 'node:crypto';

const TOKEN_LIFETIME_SECONDS = 3600;

function toBase64Url(value: object): string {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

// The assertion a service account trades for an access token: a JWT signed with RS256 by its private key.
export function signServiceAccountJwt(email: string, privateKey: string, audience: string, scope: string, nowSeconds: number): string {
  const unsigned = `${toBase64Url({ alg: 'RS256', typ: 'JWT' })}.${toBase64Url({ iss: email, scope, aud: audience, iat: nowSeconds, exp: nowSeconds + TOKEN_LIFETIME_SECONDS })}`;
  const signature = createSign('RSA-SHA256').update(unsigned).sign(privateKey).toString('base64url');
  return `${unsigned}.${signature}`;
}
