import type { ConnectionTarget } from '../../../domain/connection/model/ConnectionTarget';
import { isFileDatabase } from '../../../drivers/connection/isFileDatabase';

// Where a connection points: the file of a file database, or host and port.
export function describeConnectionAddress(target: Pick<ConnectionTarget, 'kind' | 'host' | 'port' | 'database'>): string {
  return isFileDatabase(target.kind) ? (target.database ?? '') : `${target.host}:${target.port}`;
}
