import { SQLDialect, sql } from '@codemirror/lang-sql';
import { getSqlDialect } from '../../../../../drivers/sql/getSqlDialect';
import type { LanguageSupport } from '@codemirror/language';
import type { DriverId } from '../../../../../domain/driver/model/DriverId';

export function createSqlLanguage(kind: DriverId): LanguageSupport {
  const { identifierQuote, hasHashComments, hasDollarQuotes, backslashEscapes } = getSqlDialect(kind);
  return sql({
    dialect: SQLDialect.define({
      identifierQuotes: identifierQuote,
      hashComments: hasHashComments,
      doubleDollarQuotedStrings: hasDollarQuotes,
      backslashEscapes: backslashEscapes === 'all-strings',
    }),
  });
}
