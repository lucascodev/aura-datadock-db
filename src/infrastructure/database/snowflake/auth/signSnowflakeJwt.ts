import { createHash, createPublicKey, type KeyObject } from 'node:crypto';
import { signRs256Jwt } from '../../http/auth/signRs256Jwt';

// The JWT of a key pair names the user as ACCOUNT.USER and the key by the SHA-256 of its public half, the
// fingerprint Snowflake keeps for the user.
export function signSnowflakeJwt(account: string, user: string, privateKey: KeyObject, nowSeconds: number, lifetimeSeconds: number): string {
  const publicKey = createPublicKey(privateKey).export({ type: 'spki', format: 'der' });
  const fingerprint = createHash('sha256').update(publicKey).digest('base64');
  const subject = `${account}.${user.toUpperCase()}`;
  return signRs256Jwt({ iss: `${subject}.SHA256:${fingerprint}`, sub: subject, iat: nowSeconds, exp: nowSeconds + lifetimeSeconds }, privateKey);
}
