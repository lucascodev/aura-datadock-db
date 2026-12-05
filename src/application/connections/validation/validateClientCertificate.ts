import { l10n } from '../../../domain/i18n/translation/l10n';
import type { ConnectionFieldErrors } from '../model/ConnectionValidation';
import type { ConnectionInput } from '../model/ConnectionInput';

// The server needs both files of the pair: a certificate without its key cannot prove who the client is.
export function validateClientCertificate(input: Pick<ConnectionInput, 'tlsMode' | 'certFile' | 'keyFile'>): ConnectionFieldErrors {
  const hasCertificate = input.certFile.trim().length > 0;
  const hasKey = input.keyFile.trim().length > 0;
  if (input.tlsMode === 'off' || hasCertificate === hasKey) {
    return {};
  }
  return hasCertificate ? { keyFile: l10n.t('Choose the key of the client certificate.') } : { certFile: l10n.t('Choose the client certificate of this key.') };
}
