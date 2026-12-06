const ACCOUNT_DOMAIN = /\.snowflakecomputing\.(com|cn)$/i;

// The account a key pair signs for, in upper case: myorg-myaccount for myorg-myaccount.snowflakecomputing.com,
// and only the locator xy12345 for a host with a region, as xy12345.us-east-2.aws.snowflakecomputing.com.
export function toSnowflakeAccount(host: string): string {
  return host.replace(ACCOUNT_DOMAIN, '').split('.')[0].toUpperCase();
}
