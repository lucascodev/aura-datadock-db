import type { AiToolFinder } from '../../../../application/ai/ports/AiToolFinder';
import { CLI_TOOLS, OLLAMA_COMMAND } from '../constants/cliTools';
import { findExecutable } from './findExecutable';

// A tool counts as installed when its command is on the PATH.
export function createAiToolFinder(): AiToolFinder {
  return {
    isInstalled: async (kind) => {
      const command = kind === 'ollama' ? OLLAMA_COMMAND : CLI_TOOLS[kind]?.command;
      return command !== undefined && (await findExecutable(command)) !== undefined;
    },
  };
}
