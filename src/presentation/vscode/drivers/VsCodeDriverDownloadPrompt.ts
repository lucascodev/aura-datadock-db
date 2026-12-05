import * as vscode from 'vscode';
import type { DriverDownloadPrompt } from '../../../application/driverPackages/ports/DriverDownloadPrompt';
import type { DriverPackageInfo } from '../../../domain/driverPackages/model/DriverPackageInfo';
import { l10n } from '../../../domain/i18n/translation/l10n';

const BYTES_PER_MEGABYTE = 1024 * 1024;

function toMegabytes(bytes: number): string {
  return (bytes / BYTES_PER_MEGABYTE).toFixed(bytes < 10 * BYTES_PER_MEGABYTE ? 1 : 0);
}

// The download is the user's choice: a modal says what is fetched, how big it is and under which license.
export class VsCodeDriverDownloadPrompt implements DriverDownloadPrompt {
  async confirm(info: DriverPackageInfo): Promise<boolean> {
    const download = l10n.t('Download');
    const answer = await vscode.window.showInformationMessage(
      l10n.t('Download the {0} driver ({1} MB, {2} license)?', info.label, toMegabytes(info.downloadBytes), info.license),
      {
        modal: true,
        detail: l10n.t(
          'The {0} library {1} is not shipped with the extension. It is fetched from the npm registry once, checked against the checksum the extension pins, and kept for the next connections.',
          info.label,
          info.version,
        ),
      },
      download,
    );
    return answer === download;
  }

  showProgress<Result>(info: DriverPackageInfo, task: () => Promise<Result>): Promise<Result> {
    return Promise.resolve(
      vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: l10n.t('Downloading the {0} driver…', info.label) }, task),
    );
  }
}
