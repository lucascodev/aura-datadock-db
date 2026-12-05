/** The two kinds of credentials file the driver reads: a key of a service account, and the user credentials that
 * gcloud auth application-default login writes. */
export type GoogleCredentials =
  | {
      readonly type: 'service_account';
      readonly client_email: string;
      readonly private_key: string;
      readonly token_uri?: string;
      readonly project_id?: string;
    }
  | {
      readonly type: 'authorized_user';
      readonly client_id: string;
      readonly client_secret: string;
      readonly refresh_token: string;
      readonly quota_project_id?: string;
    };
