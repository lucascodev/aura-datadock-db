/** A bearer token of Google and when it stops being accepted. */
export interface AccessToken {
  readonly value: string;
  readonly expiresAt: number;
}
