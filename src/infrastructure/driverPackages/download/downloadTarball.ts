import type { ClientRequest, IncomingMessage } from 'node:http';
import { get } from 'node:https';
import { l10n } from '../../../domain/i18n/translation/l10n';

const MAX_REDIRECTS = 5;
const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);
const HTTP_SUCCESS = 200;

function requireHttps(url: string): URL {
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:') {
    throw new Error(l10n.t('Drivers are downloaded only over HTTPS, and this address is not: {0}', url));
  }
  return parsed;
}

function readBody(response: IncomingMessage, request: ClientRequest, maxBytes: number, url: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let received = 0;
    response.on('data', (chunk: Buffer) => {
      received += chunk.length;
      if (received > maxBytes) {
        request.destroy(new Error(l10n.t('The driver download is larger than expected: {0}', url)));
        return;
      }
      chunks.push(chunk);
    });
    response.on('end', () => resolve(Buffer.concat(chunks)));
    response.on('error', reject);
    request.on('error', reject);
  });
}

// Only HTTPS, redirects included, and never more bytes than the tarball is known to have.
export function downloadTarball(url: string, maxBytes: number, redirects = 0): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const request = get(requireHttps(url), (response) => {
      const location = response.headers.location;
      if (response.statusCode !== HTTP_SUCCESS) {
        // The body of a redirect or an error is not needed, and reading it frees the socket.
        response.resume();
      }
      if (REDIRECT_STATUSES.has(response.statusCode ?? 0) && location && redirects < MAX_REDIRECTS) {
        downloadTarball(new URL(location, url).toString(), maxBytes, redirects + 1).then(resolve, reject);
      } else if (response.statusCode !== HTTP_SUCCESS) {
        reject(new Error(l10n.t('The driver download failed with HTTP {0}: {1}', response.statusCode ?? 0, url)));
      } else {
        readBody(response, request, maxBytes, url).then(resolve, reject);
      }
    });
    request.on('error', reject);
  });
}
