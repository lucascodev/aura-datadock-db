import type { ConnectionTarget } from '../../../../domain/connection/model/ConnectionTarget';
import type { TableEditorDependencies } from '../model/TableEditorDependencies';

// The version only decorates the header of the table screen, so failing to read it is logged and nothing else.
export async function readServerVersion(dependencies: Pick<TableEditorDependencies, 'getAdapter' | 'log'>, target: ConnectionTarget): Promise<string | undefined> {
  try {
    const adapter = await dependencies.getAdapter(target.id);
    return await adapter.readServerVersion?.();
  } catch (error) {
    dependencies.log(`[${target.name}] Could not read the server version: ${error instanceof Error ? error.message : String(error)}`);
    return undefined;
  }
}
