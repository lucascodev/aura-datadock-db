// The part of hdb, the pure JavaScript client of SAP, that the adapter uses; the package ships no types.
declare module 'hdb' {
  interface ColumnMetadata {
    readonly columnDisplayName: string;
    readonly dataType: number;
    readonly length?: number;
    readonly fraction?: number;
  }

  interface Lob {
    read(callback: (error: Error | null, buffer: Buffer | null) => void): void;
  }

  interface ResultSet {
    readonly metadata: readonly ColumnMetadata[];
    readonly closed: boolean;
    /** A stream of arrays of rows, each row an array in the order of the metadata. */
    createArrayStream(): NodeJS.ReadableStream & AsyncIterable<unknown[][]>;
    close(callback?: (error?: Error | null) => void): void;
  }

  /** A query gives a result set, DML the number of rows it changed, and DDL nothing. */
  type ExecuteResult = ResultSet | number | undefined;
  type ExecuteCallback = (error: Error | null, result?: ExecuteResult) => void;

  interface ExecuteOptions {
    readonly rowsAsArray: true;
  }

  interface Statement {
    execute(values: readonly unknown[], options: ExecuteOptions, callback: ExecuteCallback): void;
    drop(callback?: (error: Error | null) => void): void;
  }

  interface ClientOptions {
    readonly host: string;
    readonly port: number;
    readonly user: string;
    readonly password: string;
    readonly databaseName?: string;
    readonly useTLS?: boolean;
    readonly rejectUnauthorized?: boolean;
    readonly ca?: string;
    readonly servername?: string;
    readonly cert?: string | Buffer;
    readonly key?: string | Buffer;
  }

  interface Client {
    connect(callback: (error: Error | null) => void): void;
    execute(command: string, options: ExecuteOptions, callback: ExecuteCallback): void;
    prepare(command: string, callback: (error: Error | null, statement: Statement) => void): void;
    setAutoCommit(autoCommit: boolean): void;
    commit(callback: (error: Error | null) => void): void;
    rollback(callback: (error: Error | null) => void): void;
    close(): void;
    on(event: 'close', listener: () => void): void;
    on(event: 'error', listener: (error: Error) => void): void;
  }

  function createClient(options: ClientOptions): Client;
}
