import { createSign, type KeyObject } from 'node:crypto';

function toBase64Url(value: object): string {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

// A JWT signed with RS256, the way Google service accounts and Snowflake key pairs prove who they are.
export function signRs256Jwt(claims: object, privateKey: string | KeyObject): string {
  const unsigned = `${toBase64Url({ alg: 'RS256', typ: 'JWT' })}.${toBase64Url(claims)}`;
  return `${unsigned}.${createSign('RSA-SHA256').update(unsigned).sign(privateKey).toString('base64url')}`;
}
