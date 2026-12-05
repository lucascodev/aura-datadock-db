import type { ParameterizedStatement } from '../../../domain/database/model/ParameterizedStatement';

export interface TablePageQuery {
  readonly page: ParameterizedStatement;
  readonly count: ParameterizedStatement;
}
