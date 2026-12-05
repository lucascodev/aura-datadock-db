import type { RedisRows } from '../model/RedisRows';
import { toPlainReply } from './toPlainReply';

const VALUE_COLUMN = 'value';
// Replies of these commands pair each name with a value: HSCAN and ZSCAN as one flat list, after the cursor.
const PAIRED_SCANS: Readonly<Record<string, readonly [string, string]>> = { HSCAN: ['field', 'value'], ZSCAN: ['member', 'score'] };
const SINGLE_SCANS: Readonly<Record<string, string>> = { SCAN: 'key', SSCAN: 'member' };
const INFO_LINE = /^([^#:][^:]*):(.*)$/;

function toCell(value: unknown): unknown {
  return typeof value === 'object' && value !== null ? JSON.stringify(value) : (value ?? null);
}

function pairs(items: readonly unknown[], columns: readonly [string, string]): RedisRows {
  const rows: unknown[][] = [];
  for (let index = 0; index + 1 < items.length; index += 2) {
    rows.push([toCell(items[index]), toCell(items[index + 1])]);
  }
  return { columns: [...columns], rows };
}

function listToRows(command: string, items: readonly unknown[]): RedisRows {
  const scan = command in PAIRED_SCANS || command in SINGLE_SCANS ? (items[1] as unknown[]) : undefined;
  if (scan && command in PAIRED_SCANS) {
    return pairs(scan, PAIRED_SCANS[command]);
  }
  if (scan) {
    return { columns: [SINGLE_SCANS[command]], rows: scan.map((item) => [toCell(item)]) };
  }
  // ZRANGE WITHSCORES and the like come as a list of [member, score] pairs in RESP3.
  if (items.length > 0 && items.every((item) => Array.isArray(item) && item.length === 2 && !Array.isArray(item[1]))) {
    return { columns: ['member', 'score'], rows: items.map((item) => (item as unknown[]).map(toCell)) };
  }
  return { columns: [VALUE_COLUMN], rows: items.map((item) => [toCell(item)]) };
}

// INFO answers with text: section titles after #, then one field:value per line.
function infoToRows(text: string): RedisRows {
  const rows = text.split(/\r?\n/).flatMap((line) => {
    const match = INFO_LINE.exec(line);
    return match ? [[match[1], match[2]]] : [];
  });
  return { columns: ['field', VALUE_COLUMN], rows };
}

// The grid follows the shape of the reply: a map as fields and values, the text of INFO as its fields, the items
// of a list or of a scan one per row, and anything else in one cell.
export function toReplyRows(args: readonly string[], reply: unknown): RedisRows {
  const command = (args[0] ?? '').toUpperCase();
  const plain = toPlainReply(reply);
  if (Array.isArray(plain)) {
    return listToRows(command, plain);
  }
  if (typeof plain === 'object' && plain !== null) {
    return { columns: ['field', VALUE_COLUMN], rows: Object.entries(plain).map(([field, value]) => [field, toCell(value)]) };
  }
  if (command === 'INFO' && typeof plain === 'string') {
    return infoToRows(plain);
  }
  return { columns: [VALUE_COLUMN], rows: [[toCell(plain)]] };
}
