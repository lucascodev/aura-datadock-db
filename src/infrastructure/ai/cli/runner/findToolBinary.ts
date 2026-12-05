import type { CliTool } from '../model/CliTool';
import { findAppBinary } from './findAppBinary';
import { findExecutable } from './findExecutable';

// The command on the PATH comes first; a desktop app that carries the tool is the fallback.
export async function findToolBinary(tool: CliTool): Promise<string | undefined> {
  return (await findExecutable(tool.command)) ?? (await findAppBinary(tool.app));
}
