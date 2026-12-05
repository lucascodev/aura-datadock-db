import type { AdapterContext } from '../../src/domain/database/model/AdapterContext';

// Tests reach only drivers shipped with the extension, so asking for a downloaded one is a mistake of the test.
export const TEST_ADAPTER_CONTEXT: AdapterContext = {
  driverPackages: { load: (packageId) => Promise.reject(new Error(`No driver package in tests: ${packageId}`)) },
};
