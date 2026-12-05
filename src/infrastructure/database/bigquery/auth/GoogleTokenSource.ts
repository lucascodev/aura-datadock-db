import type { AccessToken } from '../model/AccessToken';
import type { GoogleCredentials } from '../model/GoogleCredentials';
import { requestAccessToken } from './requestAccessToken';

// A token is renewed a minute before it expires, so a request never goes out with one about to stop working.
const RENEW_BEFORE_MS = 60_000;

export class GoogleTokenSource {
  private token?: Promise<AccessToken>;

  constructor(private readonly credentials: GoogleCredentials) {}

  async authorization(): Promise<string> {
    return `Bearer ${(await this.currentToken()).value}`;
  }

  get projectId(): string | undefined {
    return this.credentials.type === 'service_account' ? this.credentials.project_id : this.credentials.quota_project_id;
  }

  // A request that failed was already reported to its caller, so the next one asks for a new token.
  private async currentToken(): Promise<AccessToken> {
    const cached = this.token ? await this.token.catch(() => undefined) : undefined;
    if (cached && cached.expiresAt - RENEW_BEFORE_MS > Date.now()) {
      return cached;
    }
    this.token = requestAccessToken(this.credentials, Date.now());
    return this.token;
  }
}
