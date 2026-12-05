import type { IncomingMessage } from 'node:http';

/**
 * A statement on its way: the answer arrives once ClickHouse starts sending the result, which for a long query is
 * only at its end, so the request can be aborted before there is any answer.
 */
export interface ClickHouseResponse {
  readonly incoming: Promise<IncomingMessage>;
  abort(): void;
}
