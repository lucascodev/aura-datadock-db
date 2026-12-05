import { l10n } from '../../../../domain/i18n/translation/l10n';
import type { RiskVerdict } from '../../model/RiskVerdict';
import { DESTRUCTIVE_COMMANDS, DESTRUCTIVE_SUBCOMMANDS, READ_COMMANDS, READ_SUBCOMMANDS } from '../constants/redisCommandRisks';

// The risk comes from the command and, for commands such as CONFIG, from its subcommand.
export function classifyRedisCommand(args: readonly string[]): RiskVerdict {
  const command = (args[0] ?? '').toUpperCase();
  const withSubcommand = `${command} ${(args[1] ?? '').toUpperCase()}`;
  if (DESTRUCTIVE_COMMANDS.has(command) || DESTRUCTIVE_SUBCOMMANDS.has(withSubcommand)) {
    return { risk: 'destructive', reason: l10n.t('{0} removes data or changes how the server runs', DESTRUCTIVE_COMMANDS.has(command) ? command : withSubcommand) };
  }
  const readSubcommands = READ_SUBCOMMANDS.get(command);
  if (readSubcommands) {
    const subcommand = (args[1] ?? '').toUpperCase();
    return readSubcommands.length === 0 || readSubcommands.includes(subcommand) ? { risk: 'read' } : { risk: 'write' };
  }
  return READ_COMMANDS.has(command) ? { risk: 'read' } : { risk: 'write' };
}
