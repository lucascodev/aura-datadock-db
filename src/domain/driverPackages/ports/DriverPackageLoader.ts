/** Gives a driver library that is not shipped with the extension, downloading it first when needed. */
export interface DriverPackageLoader {
  load(packageId: string): Promise<unknown>;
}
