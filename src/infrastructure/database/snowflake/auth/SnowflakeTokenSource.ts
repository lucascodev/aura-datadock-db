import type { SnowflakeAuthorization } from '../model/SnowflakeAuthorization';
import type { SnowflakeCredentials } from '../model/SnowflakeCredentials';
import { signSnowflakeJwt } from './signSnowflakeJwt';
import { MS_PER_SECOND } from '../../constants/msPerSecond';

// Snowflake takes a key pair JWT for an hour at most; it is signed here, so a new one is signed well before.
const JWT_LIFETIME_SECONDS = 3600;
const RENEW_BEFORE_SECONDS = 300;

export class SnowflakeTokenSource {
  private jwt?: { readonly token: string; readonly expiresAt: number };

  constructor(private readonly credentials: SnowflakeCredentials) {}

  authorize(): SnowflakeAuthorization {
    if (this.credentials.kind === 'token') {
      return { token: this.credentials.token, tokenType: 'PROGRAMMATIC_ACCESS_TOKEN' };
    }
    const nowSeconds = Math.floor(Date.now() / MS_PER_SECOND);
    if (!this.jwt || this.jwt.expiresAt - RENEW_BEFORE_SECONDS <= nowSeconds) {
      const { account, user, privateKey } = this.credentials;
      this.jwt = { token: signSnowflakeJwt(account, user, privateKey, nowSeconds, JWT_LIFETIME_SECONDS), expiresAt: nowSeconds + JWT_LIFETIME_SECONDS };
    }
    return { token: this.jwt.token, tokenType: 'KEYPAIR_JWT' };
  }
}
