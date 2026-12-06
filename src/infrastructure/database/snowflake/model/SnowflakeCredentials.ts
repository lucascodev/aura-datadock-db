import type { KeyObject } from 'node:crypto';

/** How a user signs in: with a programmatic access token, or with the private key of a key pair set for them. */
export type SnowflakeCredentials =
  | { readonly kind: 'token'; readonly token: string }
  | { readonly kind: 'keyPair'; readonly account: string; readonly user: string; readonly privateKey: KeyObject };
