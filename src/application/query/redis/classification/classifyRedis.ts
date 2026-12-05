import { classifyParsedStatements } from '../../analysis/classification/classifyParsedStatements';
import type { QueryClassification } from '../../model/QueryClassification';
import { tokenizeRedisLine } from '../lexing/tokenizeRedisLine';
import { scanRedisCommands } from '../statements/scanRedisCommands';
import { classifyRedisCommand } from './classifyRedisCommand';

export function classifyRedis(text: string): QueryClassification {
  const texts = scanRedisCommands(text).map((statement) => statement.text);
  return classifyParsedStatements(texts, (line) => classifyRedisCommand(tokenizeRedisLine(line)));
}
