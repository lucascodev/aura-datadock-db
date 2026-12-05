import { fork, type ChildProcess, type ForkOptions } from 'node:child_process';
import { l10n } from '../../../../domain/i18n/translation/l10n';
import type { SqliteWorkerRequest } from '../model/SqliteWorkerRequest';
import type { SqliteWorkerResponse } from '../model/SqliteWorkerResponse';

type RequestBody = SqliteWorkerRequest extends infer Request ? (Request extends { id: number } ? Omit<Request, 'id'> : never) : never;

interface Pending {
  resolve(result: unknown): void;
  reject(error: Error): void;
}

// node:sqlite has no way to interrupt a running query, and a worker thread cannot be stopped while SQLite runs, so the
// connection lives in a process of its own. Cancelling kills it; the next request starts another one and opens the
// file again, with the same read-only setting.
const WORKER_OPTIONS: ForkOptions = {
  // Structured clone keeps BLOBs as bytes on the way back.
  serialization: 'advanced',
  // Inside VS Code the executable is Electron, which this makes behave as Node.
  env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
  // A debugger flag of the extension host would make the worker fight for the same port.
  execArgv: [],
  stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
};
export class SqliteWorkerClient {
  private worker?: ChildProcess;
  private nextId = 1;
  private readonly pending = new Map<number, Pending>();
  private isReadOnly = false;
  private exitListener?: () => void;

  constructor(
    private readonly workerPath: string,
    private readonly databasePath: string,
  ) {}

  onUnexpectedExit(listener: () => void): void {
    this.exitListener = listener;
  }

  async open(): Promise<void> {
    await this.request({ op: 'open', path: this.databasePath, isReadOnly: this.isReadOnly });
  }

  async makeReadOnly(): Promise<void> {
    this.isReadOnly = true;
    await this.open();
  }

  request<Result>(body: RequestBody): Promise<Result> {
    const worker = this.ensureWorker(body.op !== 'open');
    const id = this.nextId++;
    return new Promise<Result>((resolve, reject) => {
      this.pending.set(id, { resolve: (result) => resolve(result as Result), reject });
      worker.send({ ...body, id });
    });
  }

  async terminate(): Promise<void> {
    const worker = this.worker;
    this.worker = undefined;
    this.rejectAll(new Error(l10n.t('The query was canceled.')));
    worker?.kill('SIGKILL');
  }

  private ensureWorker(opensFile: boolean): ChildProcess {
    if (this.worker) {
      return this.worker;
    }
    const worker = fork(this.workerPath, [], WORKER_OPTIONS);
    worker.on('message', (response: SqliteWorkerResponse) => this.settle(response));
    worker.on('error', (error) => this.rejectAll(error));
    worker.on('exit', () => this.handleExit(worker));
    this.worker = worker;
    if (opensFile) {
      worker.send({ op: 'open', path: this.databasePath, isReadOnly: this.isReadOnly, id: 0 });
    }
    return worker;
  }

  private settle(response: SqliteWorkerResponse): void {
    const pending = this.pending.get(response.id);
    this.pending.delete(response.id);
    if (response.ok) {
      pending?.resolve(response.result);
    } else {
      pending?.reject(new Error(response.message));
    }
  }

  private handleExit(worker: ChildProcess): void {
    if (this.worker === worker) {
      this.worker = undefined;
      this.rejectAll(new Error(l10n.t('The SQLite process stopped.')));
      this.exitListener?.();
    }
  }

  private rejectAll(error: Error): void {
    this.pending.forEach((pending) => pending.reject(error));
    this.pending.clear();
  }
}
