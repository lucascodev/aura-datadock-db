import type { AiToolFinder } from '../../../../application/ai/ports/AiToolFinder';
import { CLI_TOOLS, OLLAMA_COMMAND } from '../constants/cliTools';
import { findExecutable } from './findExecutable';
import { findToolBinary } from './findToolBinary';

// A tool counts as installed when its command is on the PATH or a desktop app carries it.
export function createAiToolFinder(): AiToolFinder {
  return {
    isInstalled: async (kind) => {
      if (kind === 'ollama') {
        return (await findExecutable(OLLAMA_COMMAND)) !== undefined;
      }
      const tool = CLI_TOOLS[kind];
      return tool !== undefined && (await findToolBinary(tool)) !== undefined;
    },
  };
}
