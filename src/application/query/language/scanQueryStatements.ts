import type { DriverId } from '../../../domain/driver/model/DriverId';
import { getDriver } from '../../../drivers/catalog/getDriver';
import { scanStatements } from '../analysis/statements/scanStatements';
import type { SqlStatement } from '../model/SqlStatement';
import { scanMongoshStatements } from '../mongosh/statements/scanMongoshStatements';

// The statements of an editor, split by the rules of the language of its database.
export function scanQueryStatements(text: string, kind?: DriverId): SqlStatement[] {
  return kind && getDriver(kind).dataModel === 'document' ? scanMongoshStatements(text) : scanStatements(text, kind);
}
