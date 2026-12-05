import { SIZE_COLUMN } from '../../../domain/database/keys/constants/keyColumns';
import { buildTextToRedisPrompt } from '../../ai/prompts/buildTextToRedisPrompt';
import { buildKeyChange } from '../../editing/keys/buildKeyChange';
import { buildKeyPageQuery } from '../../editing/keys/buildKeyPageQuery';
import { buildKeySelect } from '../../editing/keys/buildKeySelect';
import { classifyRedis } from '../../query/redis/classification/classifyRedis';
import { scanRedisCommands } from '../../query/redis/statements/scanRedisCommands';
import type { DataModelRules } from '../model/DataModelRules';

// Keys are queried with redis-cli commands, read by the extension, and changed with key commands in JSON.
// The size is counted by the server, so it is the one column that cannot be typed.
export function keyValueRules(): DataModelRules {
  return {
    scanStatements: (text) => scanRedisCommands(text),
    classify: (text) => classifyRedis(text),
    buildPrompt: (_kind, schema, question) => buildTextToRedisPrompt(schema, question),
    buildBrowsePage: (table, _kind, request) => buildKeyPageQuery(table, request),
    buildBrowseSelect: (table, _kind, selection) => buildKeySelect(table, selection),
    buildChange: (table, _kind, change) => buildKeyChange(table, change),
    isColumnEditable: (column) => column.name !== SIZE_COLUMN,
  };
}
