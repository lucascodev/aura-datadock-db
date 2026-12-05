import { l10n } from '../../../../domain/i18n/translation/l10n';

const ESCAPES: Readonly<Record<string, string>> = { n: '\n', r: '\r', t: '\t', b: '\b', a: '\x07', '"': '"', '\\': '\\' };
const HEX_ESCAPE = /^x([0-9a-f]{2})/i;
const ARGUMENT_SEPARATOR = /\s/;

// A double-quoted argument takes the escapes of redis-cli, \n, \t, \" and \xHH among them; a single-quoted one only \'.
function readQuoted(line: string, start: number): { readonly text: string; readonly end: number } {
  const quote = line[start];
  let text = '';
  let index = start + 1;
  while (index < line.length && line[index] !== quote) {
    const hex = quote === '"' && line[index] === '\\' ? HEX_ESCAPE.exec(line.slice(index + 1)) : null;
    if (hex) {
      text += String.fromCharCode(parseInt(hex[1], 16));
      index += hex[0].length + 1;
    } else if (line[index] === '\\' && index + 1 < line.length && (quote === '"' ? line[index + 1] in ESCAPES : line[index + 1] === "'")) {
      text += quote === '"' ? ESCAPES[line[index + 1]] : "'";
      index += 2;
    } else {
      text += line[index++];
    }
  }
  if (index >= line.length || (index + 1 < line.length && !ARGUMENT_SEPARATOR.test(line[index + 1]))) {
    throw new Error(l10n.t('A quoted argument must end with its quote, followed by a space or the end of the line.'));
  }
  return { text, end: index + 1 };
}

// Splits one command line into its arguments, as redis-cli does.
export function tokenizeRedisLine(line: string): string[] {
  const args: string[] = [];
  let index = 0;
  while (index < line.length) {
    if (ARGUMENT_SEPARATOR.test(line[index])) {
      index++;
    } else if (line[index] === '"' || line[index] === "'") {
      const quoted = readQuoted(line, index);
      args.push(quoted.text);
      index = quoted.end;
    } else {
      const end = line.slice(index).search(ARGUMENT_SEPARATOR);
      args.push(end === -1 ? line.slice(index) : line.slice(index, index + end));
      index = end === -1 ? line.length : index + end;
    }
  }
  return args;
}
