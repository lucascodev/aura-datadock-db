import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CliProvider } from '../../../../src/infrastructure/ai/cli/runner/CliProvider';
import { findExecutable } from '../../../../src/infrastructure/ai/cli/runner/findExecutable';

// A stand-in for a tool such as claude -p: it reads the prompt from stdin and prints an answer, or fails on demand.
function fakeTool(): string {
  const script = join(mkdtempSync(join(tmpdir(), 'datadock-cli-')), 'tool.js');
  writeFileSync(script, `let input = '';
process.stdin.on('data', (chunk) => (input += chunk));
process.stdin.on('end', () => {
  if (input.includes('fail')) { process.stderr.write('not signed in'); process.exit(3); }
  process.stdout.write('\\nSELECT ' + JSON.stringify(input.split('\\n').pop()) + ';\\n');
});`);
  return script;
}

describe('command line AI tools', () => {
  it('sends the prompt through standard input and takes what the tool prints', async () => {
    const provider = new CliProvider({ label: 'Fake', command: 'node', args: [fakeTool()] });
    expect(provider.label).toBe('Fake');
    await expect(provider.complete({ system: 'You write SQL.', prompt: 'paid orders' })).resolves.toBe('SELECT "paid orders";');
  });

  it('reports the code and the error output of a tool that fails', async () => {
    const provider = new CliProvider({ label: 'Fake', command: 'node', args: [fakeTool()] });
    await expect(provider.complete({ system: 's', prompt: 'fail' })).rejects.toThrow('Fake stopped with code 3: not signed in');
  });

  it('says a tool is not installed when its command is not on the PATH', async () => {
    expect(await findExecutable('node')).toBeTruthy();
    expect(await findExecutable('datadock-no-such-tool')).toBeUndefined();
    await expect(new CliProvider({ label: 'Missing', command: 'datadock-no-such-tool', args: [] }).complete({ system: 's', prompt: 'p' })).rejects.toThrow('Missing is not installed');
  });

  it('stops the tool when the request is cancelled', async () => {
    const script = join(mkdtempSync(join(tmpdir(), 'datadock-cli-')), 'slow.js');
    writeFileSync(script, 'setTimeout(() => {}, 60000);');
    const abort = new AbortController();
    const answer = new CliProvider({ label: 'Slow', command: 'node', args: [script] }).complete({ system: 's', prompt: 'p', signal: abort.signal });
    setTimeout(() => abort.abort(), 200);
    await expect(answer).rejects.toThrow(/abort/i);
  });
});
