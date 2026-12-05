import { createHash } from 'node:crypto';

// The form npm publishes in dist.integrity and package-lock.json: "sha512-" and the base64 digest.
export function computeIntegrity(data: Buffer): string {
  return `sha512-${createHash('sha512').update(data).digest('base64')}`;
}
