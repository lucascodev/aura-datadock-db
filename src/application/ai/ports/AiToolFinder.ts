import type { AiProviderKind } from '../model/AiProviderKind';

/** Tells which local tools are installed: the command line tools and Ollama. */
export interface AiToolFinder {
  isInstalled(kind: AiProviderKind): Promise<boolean>;
}
