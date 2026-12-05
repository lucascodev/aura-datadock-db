import type { OracleMetadata } from '../model/OracleModule';

type ColumnType = Pick<OracleMetadata, 'dbTypeName' | 'precision' | 'scale'>;

// The result grid names each column with its type as Oracle writes it, NUMBER(10,2) or VARCHAR2.
export function toOracleTypeName(metadata: ColumnType): string | undefined {
  const name = metadata.dbTypeName;
  if (name === 'NUMBER' && metadata.precision) {
    return metadata.scale ? `NUMBER(${metadata.precision},${metadata.scale})` : `NUMBER(${metadata.precision})`;
  }
  return name;
}
