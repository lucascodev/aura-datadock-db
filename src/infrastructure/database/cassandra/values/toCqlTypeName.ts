import { types } from 'cassandra-driver';
import type { CassandraType } from '../model/CassandraType';

const NAMES_BY_CODE = new Map(Object.entries(types.dataTypes).flatMap(([name, code]) => (typeof code === 'number' ? [[code, name] as const] : [])));
// The protocol sends varchar for text columns; text is the name CQL and system_schema use.
NAMES_BY_CODE.set(types.dataTypes.varchar, 'text');

// list<text>, map<text, int>, frozen tuples and user types, written as CQL writes them.
export function toCqlTypeName(type: CassandraType): string {
  const name = NAMES_BY_CODE.get(type.code) ?? 'custom';
  if (Array.isArray(type.info)) {
    return `${name}<${(type.info as CassandraType[]).map(toCqlTypeName).join(', ')}>`;
  }
  const info = type.info as { code?: number; name?: string } | undefined;
  if (info && typeof info.code === 'number') {
    return `${name}<${toCqlTypeName(info as CassandraType)}>`;
  }
  return type.code === types.dataTypes.udt && info?.name ? info.name : name;
}
