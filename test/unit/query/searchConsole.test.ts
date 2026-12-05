import { describe, expect, it } from 'vitest';
import { classifyConsole } from '../../../src/application/query/console/classification/classifyConsole';
import { parseConsoleRequest } from '../../../src/application/query/console/parsing/parseConsoleRequest';
import { scanConsoleRequests } from '../../../src/application/query/console/statements/scanConsoleRequests';

const CONSOLE = `# orders paid this year
GET /orders/_search
{
  "query": { "term": { "status": "paid" } }
}

// the SQL API
POST _sql?format=json
{
  "query": """
    SELECT status, COUNT(*)
    FROM orders
    GROUP BY status
  """
}
DELETE /orders/_doc/42`;

describe('console requests', () => {
  it('splits the text at each method line, leaving comments and blank lines out', () => {
    const statements = scanConsoleRequests(CONSOLE);
    expect(statements.map((statement) => statement.text.split('\n')[0])).toEqual(['GET /orders/_search', 'POST _sql?format=json', 'DELETE /orders/_doc/42']);
    expect(statements[0].text.endsWith('}')).toBe(true);
    expect(CONSOLE.slice(statements[1].start, statements[1].end)).toBe(statements[1].text);
  });

  it('never splits inside a triple-quoted string', () => {
    const text = 'POST _sql\n{"query": """\nGET is not a request here\n"""}';
    expect(scanConsoleRequests(text)).toHaveLength(1);
  });

  it('reads the method, the path and the body, turning triple-quoted strings into JSON strings', () => {
    const [, sql] = scanConsoleRequests(CONSOLE);
    const request = parseConsoleRequest(sql.text);
    expect(request).toMatchObject({ method: 'POST', path: '/_sql?format=json', isNdjson: false });
    expect(JSON.parse(request.body ?? '').query).toContain('GROUP BY status');
    expect(parseConsoleRequest('get _cat/indices')).toEqual({ method: 'GET', path: '/_cat/indices', isNdjson: false });
  });

  it('sends several JSON values, or any body of _bulk, as newline-delimited JSON', () => {
    const bulk = parseConsoleRequest('POST /orders/_bulk\n{"index": {"_id": "1"}}\n{"status": "paid",\n "total": 10}');
    expect(bulk).toMatchObject({ isNdjson: true, body: '{"index": {"_id": "1"}}\n{"status": "paid",  "total": 10}\n' });
    expect(parseConsoleRequest('POST /_bulk\n{"delete": {"_index": "orders", "_id": "1"}}').isNdjson).toBe(true);
  });

  it('says what is wrong with a request it cannot read', () => {
    expect(() => parseConsoleRequest('orders/_search')).toThrow('A request starts with a method and a path');
    expect(() => parseConsoleRequest('GET /orders/_search\n{"query": ')).toThrow('missing a closing bracket');
    expect(() => parseConsoleRequest('GET /orders/_search\n{"size": 10,}')).toThrow('not valid JSON');
    expect(() => parseConsoleRequest('GET /orders/_search\nsize=10')).toThrow('The body of a request is JSON');
  });

  it('judges each request by its method and endpoint', () => {
    expect(classifyConsole('GET /orders/_search\nPOST /orders/_count\n{}\nPOST /_sql\n{"query": "SELECT 1"}').risk).toBe('read');
    expect(classifyConsole('POST /orders/_doc\n{"status": "paid"}').risk).toBe('write');
    expect(classifyConsole('DELETE /orders/_doc/42?refresh=wait_for').risk).toBe('write');
    expect(classifyConsole('POST /orders/_update_by_query\n{}').risk).toBe('write');
    expect(classifyConsole('DELETE /orders')).toMatchObject({ risk: 'destructive', reasons: ['DELETE /orders removes it from the cluster'] });
    expect(classifyConsole('POST /orders/_delete_by_query\n{"query": {"match_all": {}}}').risk).toBe('destructive');
    expect(classifyConsole('orders').risk).toBe('write');
    expect(classifyConsole(CONSOLE).statementCount).toBe(3);
  });
});
