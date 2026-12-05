import { l10n } from '../../../domain/i18n/translation/l10n';

/** A downloaded or chosen tarball does not have the sha512 pinned for it, so it is refused. */
export class DriverPackageIntegrityError extends Error {
  constructor(name: string) {
    super(l10n.t('The file of {0} does not match the checksum pinned by the extension, so it was not installed.', name));
    this.name = 'DriverPackageIntegrityError';
  }
}
