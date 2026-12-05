import { l10n } from '../../../domain/i18n/translation/l10n';
import type { DriverPackageInfo } from '../../../domain/driverPackages/model/DriverPackageInfo';

/** The driver is not installed, and it was not downloaded: the user declined, or nobody could be asked. */
export class DriverPackageMissingError extends Error {
  constructor(info: DriverPackageInfo, isDeclined: boolean) {
    super(
      isDeclined
        ? l10n.t('The {0} driver was not downloaded, so the connection cannot open.', info.label)
        : l10n.t('The {0} driver is not installed yet. Open the connection once in VS Code to download it.', info.label),
    );
    this.name = 'DriverPackageMissingError';
  }
}
