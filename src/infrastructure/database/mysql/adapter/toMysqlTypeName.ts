import type { FieldPacket } from 'mysql2';
import { MYSQL_BINARY_TYPE_NAMES, MYSQL_TYPE_NAMES } from '../constants/mysqlTypeNames';

const BINARY_CHARACTER_SET = 63;

// MariaDB names its extended types (uuid, inet6…) itself; every other column is named from its protocol code.
export function toMysqlTypeName(field: FieldPacket): string | undefined {
  if (field.extendedTypeName) {
    return field.extendedTypeName;
  }
  const code = field.columnType ?? field.type;
  if (code === undefined) {
    return undefined;
  }
  return (field.characterSet === BINARY_CHARACTER_SET ? MYSQL_BINARY_TYPE_NAMES[code] : undefined) ?? MYSQL_TYPE_NAMES[code];
}
