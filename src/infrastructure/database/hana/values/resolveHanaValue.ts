import type { ColumnMetadata, Lob } from 'hdb';
import { HANA_TEXT_LOB_CODES } from '../constants/hanaTypeNames';

function isLob(value: unknown): value is Lob {
  return typeof value === 'object' && value !== null && typeof (value as Partial<Lob>).read === 'function';
}

function readLob(lob: Lob): Promise<Buffer | null> {
  return new Promise((resolve, reject) => lob.read((error, buffer) => (error ? reject(error) : resolve(buffer))));
}

// The value of a cell for the grid. hdb gives numbers, decimals and wide integers as text, and dates in ISO form;
// a large object comes as a handle, read here whole, and one of text becomes text.
export async function resolveHanaValue(column: ColumnMetadata, value: unknown): Promise<unknown> {
  const read = isLob(value) ? await readLob(value) : value;
  return Buffer.isBuffer(read) && HANA_TEXT_LOB_CODES.has(column.dataType) ? read.toString('utf8') : read;
}
