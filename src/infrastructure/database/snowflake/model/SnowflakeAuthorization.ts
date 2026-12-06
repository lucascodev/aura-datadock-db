/** The bearer token of a request and the kind of token it is, as the SQL API asks to be told. */
export interface SnowflakeAuthorization {
  readonly token: string;
  readonly tokenType: 'KEYPAIR_JWT' | 'PROGRAMMATIC_ACCESS_TOKEN';
}
