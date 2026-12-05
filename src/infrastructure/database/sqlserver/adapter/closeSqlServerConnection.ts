import type { Connection } from 'tedious';

export function closeSqlServerConnection(connection: Connection): Promise<void> {
  return new Promise((resolve) => {
    if (connection.closed) {
      resolve();
      return;
    }
    connection.once('end', () => resolve());
    connection.close();
  });
}
