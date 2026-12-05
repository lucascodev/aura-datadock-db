import type { ConnectionTarget } from '../../../../domain/connection/model/ConnectionTarget';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import { toHttpBaseUrl } from '../../http/client/toHttpBaseUrl';
import { toHttpTls } from '../../http/client/toHttpTls';
import { GoogleTokenSource } from '../auth/GoogleTokenSource';
import { readGoogleCredentials } from '../auth/readGoogleCredentials';
import type { BigQueryEndpoint } from '../model/BigQueryEndpoint';

const API_PATH = '/bigquery/v2';
const GOOGLE_HOST = /(^|\.)googleapis\.com$/i;

// Google asks for credentials; an emulator on another host asks for none, unless a file is chosen anyway.
// The project of the connection comes first, then the one the credentials name.
export function toBigQueryEndpoint(target: ConnectionTarget): BigQueryEndpoint {
  const needsCredentials = Boolean(target.credentialsFile) || GOOGLE_HOST.test(target.host ?? '');
  const tokens = needsCredentials ? new GoogleTokenSource(readGoogleCredentials(target.credentialsFile)) : undefined;
  const project = target.database || tokens?.projectId;
  if (!project) {
    throw new Error(l10n.t('Choose the Google Cloud project of the connection.'));
  }
  return { baseUrl: `${toHttpBaseUrl(target)}${API_PATH}`, project, tls: toHttpTls(target), authorize: tokens ? () => tokens.authorization() : undefined };
}
