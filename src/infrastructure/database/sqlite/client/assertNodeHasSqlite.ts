import { l10n } from '../../../../domain/i18n/translation/l10n';
import { SQLITE_MINIMUM_NODE } from '../constants/sqliteMinimumNode';

// VS Code always has it; the MCP server runs on whatever node the AI client starts, which may be older.
export function assertNodeHasSqlite(version = process.versions.node): void {
  const [major, minor] = version.split('.').map(Number);
  const { major: neededMajor, minor: neededMinor } = SQLITE_MINIMUM_NODE;
  if (major > neededMajor || (major === neededMajor && minor >= neededMinor)) {
    return;
  }
  throw new Error(l10n.t('SQLite needs Node.js {0} or later, and this one is {1}.', `${neededMajor}.${neededMinor}`, version));
}
