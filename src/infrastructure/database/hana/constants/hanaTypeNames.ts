// The SQL name of each type code of the HANA protocol; some codes are the wire forms of one SQL type, as LONGDATE of
// TIMESTAMP and DAYDATE of DATE.
export const HANA_TYPE_NAMES: Readonly<Record<number, string>> = {
  1: 'TINYINT', 2: 'SMALLINT', 3: 'INTEGER', 4: 'BIGINT', 5: 'DECIMAL', 6: 'REAL', 7: 'DOUBLE',
  8: 'CHAR', 9: 'VARCHAR', 10: 'NCHAR', 11: 'NVARCHAR', 12: 'BINARY', 13: 'VARBINARY',
  14: 'DATE', 15: 'TIME', 16: 'TIMESTAMP', 25: 'CLOB', 26: 'NCLOB', 27: 'BLOB', 28: 'BOOLEAN',
  29: 'VARCHAR', 30: 'NVARCHAR', 33: 'VARBINARY', 51: 'TEXT', 52: 'SHORTTEXT', 53: 'BINTEXT', 55: 'ALPHANUM',
  61: 'TIMESTAMP', 62: 'SECONDDATE', 63: 'DATE', 64: 'TIME', 74: 'ST_GEOMETRY', 75: 'ST_POINT', 96: 'REAL_VECTOR',
};

// Large objects of text, read as text: CLOB, NCLOB, NLOCATOR, TEXT and BINTEXT.
export const HANA_TEXT_LOB_CODES: ReadonlySet<number> = new Set([25, 26, 32, 51, 53]);
