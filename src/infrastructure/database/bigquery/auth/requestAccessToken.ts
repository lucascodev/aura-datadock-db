import { l10n } from '../../../../domain/i18n/translation/l10n';
import { sendHttpRequest } from '../../http/client/sendHttpRequest';
import type { AccessToken } from '../model/AccessToken';
import type { GoogleCredentials } from '../model/GoogleCredentials';
import { signServiceAccountJwt } from './signServiceAccountJwt';
import { HTTP_BAD_REQUEST } from '../../constants/httpBadRequest';
import { MS_PER_SECOND } from '../../constants/msPerSecond';

const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const BIGQUERY_SCOPE = 'https://www.googleapis.com/auth/bigquery';
const JWT_GRANT = 'urn:ietf:params:oauth:grant-type:jwt-bearer';

interface TokenReply {
  readonly access_token?: string;
  readonly expires_in?: number;
  readonly error_description?: string;
  readonly error?: string;
}

function toForm(credentials: GoogleCredentials, url: string, nowMs: number): URLSearchParams {
  if (credentials.type === 'service_account') {
    return new URLSearchParams({ grant_type: JWT_GRANT, assertion: signServiceAccountJwt(credentials.client_email, credentials.private_key, url, BIGQUERY_SCOPE, Math.floor(nowMs / MS_PER_SECOND)) });
  }
  return new URLSearchParams({ grant_type: 'refresh_token', client_id: credentials.client_id, client_secret: credentials.client_secret, refresh_token: credentials.refresh_token });
}

// A service account trades a signed JWT for a token; user credentials trade their refresh token.
export async function requestAccessToken(credentials: GoogleCredentials, nowMs: number): Promise<AccessToken> {
  const url = (credentials.type === 'service_account' ? credentials.token_uri : undefined) ?? GOOGLE_TOKEN_URL;
  const reply = await sendHttpRequest({ method: 'POST', url, headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' }, body: toForm(credentials, url, nowMs).toString(), tls: {} });
  const token = reply.body as TokenReply;
  if (reply.status >= HTTP_BAD_REQUEST || !token.access_token) {
    throw new Error(l10n.t('Google refused the credentials: {0}', token.error_description ?? token.error ?? String(reply.status)));
  }
  return { value: token.access_token, expiresAt: nowMs + (token.expires_in ?? 0) * MS_PER_SECOND };
}
