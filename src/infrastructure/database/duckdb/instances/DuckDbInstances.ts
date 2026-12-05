import { resolve } from 'node:path';
import type { DuckDbInstance, DuckDbModule } from '../model/DuckDbModule';

interface OpenInstance {
  readonly instance: Promise<DuckDbInstance>;
  users: number;
}

const READ_ONLY_OPTIONS = { access_mode: 'READ_ONLY' };

// DuckDB locks a file for the process that opens it, and refuses a second instance of the same file in the same
// process. Every adapter of a file therefore shares one instance, closed when the last one lets it go, so the file is
// free again for other programs as soon as its connections close.
export class DuckDbInstances {
  private readonly open = new Map<string, OpenInstance>();

  async acquire(duckdb: DuckDbModule, path: string, isReadOnly: boolean): Promise<DuckDbInstance> {
    const key = this.keyOf(path, isReadOnly);
    const entry = this.open.get(key) ?? { instance: duckdb.DuckDBInstance.create(path, isReadOnly ? READ_ONLY_OPTIONS : {}), users: 0 };
    entry.users += 1;
    this.open.set(key, entry);
    try {
      return await entry.instance;
    } catch (error) {
      this.open.delete(key);
      throw error;
    }
  }

  release(path: string, isReadOnly: boolean): void {
    const key = this.keyOf(path, isReadOnly);
    const entry = this.open.get(key);
    if (!entry) {
      return;
    }
    entry.users -= 1;
    if (entry.users === 0) {
      this.open.delete(key);
      void entry.instance.then((instance) => instance.closeSync());
    }
  }

  private keyOf(path: string, isReadOnly: boolean): string {
    const absolute = resolve(path);
    return `${isReadOnly ? 'read-only' : 'read-write'}:${process.platform === 'win32' ? absolute.toLowerCase() : absolute}`;
  }
}
