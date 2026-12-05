// Column type codes of the MySQL protocol, named as in CREATE TABLE. Text and blob share codes and are told apart
// by the binary character set.
export const MYSQL_TYPE_NAMES: Readonly<Record<number, string>> = {
  0x00: 'decimal', 0x01: 'tinyint', 0x02: 'smallint', 0x03: 'int', 0x04: 'float', 0x05: 'double', 0x07: 'timestamp',
  0x08: 'bigint', 0x09: 'mediumint', 0x0a: 'date', 0x0b: 'time', 0x0c: 'datetime', 0x0d: 'year', 0x0e: 'date',
  0x0f: 'varchar', 0x10: 'bit', 0xf2: 'vector', 0xf5: 'json', 0xf6: 'decimal', 0xf7: 'enum', 0xf8: 'set',
  0xf9: 'tinytext', 0xfa: 'mediumtext', 0xfb: 'longtext', 0xfc: 'text', 0xfd: 'varchar', 0xfe: 'char', 0xff: 'geometry',
};

export const MYSQL_BINARY_TYPE_NAMES: Readonly<Record<number, string>> = {
  0xf9: 'tinyblob', 0xfa: 'mediumblob', 0xfb: 'longblob', 0xfc: 'blob', 0xfd: 'varbinary', 0xfe: 'binary',
};
