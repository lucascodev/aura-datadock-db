import type { DriverPackageLoader } from '../../../domain/driverPackages/ports/DriverPackageLoader';
import { DriverPackageMissingError } from '../errors/DriverPackageMissingError';
import type { DriverDownloadPrompt } from '../ports/DriverDownloadPrompt';
import type { DriverPackageStore } from '../ports/DriverPackageStore';

// A driver is downloaded only after the user agrees, once, even when several connections ask for it together.
// Without a prompt, as in the MCP server, only drivers already installed can be loaded.
export class DriverPackages implements DriverPackageLoader {
  private readonly installing = new Map<string, Promise<void>>();

  constructor(
    private readonly store: DriverPackageStore,
    private readonly prompt?: DriverDownloadPrompt,
  ) {}

  async load(packageId: string): Promise<unknown> {
    if (!(await this.store.isInstalled(packageId))) {
      await this.installOnce(packageId);
    }
    return this.store.require(packageId);
  }

  private installOnce(packageId: string): Promise<void> {
    const running = this.installing.get(packageId) ?? this.install(packageId).finally(() => this.installing.delete(packageId));
    this.installing.set(packageId, running);
    return running;
  }

  private async install(packageId: string): Promise<void> {
    const info = this.store.describe(packageId);
    if (!this.prompt) {
      throw new DriverPackageMissingError(info, false);
    }
    if (!(await this.prompt.confirm(info))) {
      throw new DriverPackageMissingError(info, true);
    }
    await this.prompt.showProgress(info, () => this.store.install(packageId));
  }
}
