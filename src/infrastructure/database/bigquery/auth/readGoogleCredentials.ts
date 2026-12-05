import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import type { GoogleCredentials } from '../model/GoogleCredentials';

const DEFAULT_FILE = 'application_default_credentials.json';
const SUPPORTED_TYPES = new Set(['service_account', 'authorized_user']);

// gcloud keeps the default credentials under %APPDATA%\gcloud on Windows and ~/.config/gcloud elsewhere;
// GOOGLE_APPLICATION_CREDENTIALS points somewhere else when set.
function findDefaultFile(): string | undefined {
  const configured = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (configured) {
    return configured;
  }
  const folder = process.platform === 'win32' && process.env.APPDATA ? join(process.env.APPDATA, 'gcloud') : join(homedir(), '.config', 'gcloud');
  const path = join(folder, DEFAULT_FILE);
  return existsSync(path) ? path : undefined;
}

// The file chosen for the connection, or the default credentials of the machine.
export function readGoogleCredentials(file: string | undefined): GoogleCredentials {
  const path = file || findDefaultFile();
  if (!path) {
    throw new Error(l10n.t('No Google credentials: choose a service account key, or run gcloud auth application-default login.'));
  }
  const credentials = JSON.parse(readFileSync(path, 'utf8')) as { type?: string };
  if (!credentials.type || !SUPPORTED_TYPES.has(credentials.type)) {
    throw new Error(l10n.t('{0} holds credentials of type {1}; use a service account key or the default credentials of gcloud.', path, credentials.type ?? '?'));
  }
  return credentials as GoogleCredentials;
}
