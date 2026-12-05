import { Connection, type ConnectionConfiguration } from 'tedious';

export function openSqlServerConnection(config: ConnectionConfiguration): Promise<Connection> {
  return new Promise((resolve, reject) => {
    const connection = new Connection(config);
    connection.connect((error) => (error ? reject(error) : resolve(connection)));
  });
}
