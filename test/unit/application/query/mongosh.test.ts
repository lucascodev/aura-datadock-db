import { describe, expect, it } from 'vitest';
import { classifyQueryText } from '../../../../src/application/query/language/classifyQueryText';
import { describeQueryLanguage } from '../../../../src/application/query/language/describeQueryLanguage';
import { scanQueryStatements } from '../../../../src/application/query/language/scanQueryStatements';
import { parseMongoshStatement } from '../../../../src/application/query/mongosh/commands/parseMongoshStatement';
import { classifyMongosh } from '../../../../src/application/query/mongosh/classification/classifyMongosh';
import { scanMongoshStatements } from '../../../../src/application/query/mongosh/statements/scanMongoshStatements';

describe('parsing mongosh', () => {
  it('reads find with its filter, projection and chained calls', () => {
    expect(parseMongoshStatement(`db.orders.find({ status: 'paid', total: { $gt: 10.5 } }, { _id: 0 }).sort({ total: -1 }).skip(5).limit(10)`)).toEqual({
      op: 'find',
      collection: 'orders',
      filter: { status: 'paid', total: { $gt: 10.5 } },
      projection: { _id: 0 },
      sort: { total: -1 },
      skip: 5,
      limit: 10,
    });
  });

  it('reads getCollection, findOne and find().count()', () => {
    expect(parseMongoshStatement(`db.getCollection("order-items").findOne()`)).toMatchObject({ op: 'find', collection: 'order-items', filter: {}, limit: 1 });
    expect(parseMongoshStatement('db.orders.find({ a: 1 }).count();')).toEqual({ op: 'count', collection: 'orders', filter: { a: 1 } });
  });

  it('turns the shell constructors into Extended JSON', () => {
    const command = parseMongoshStatement(
      `db.c.find({ _id: ObjectId("665f00000000000000000001"), at: ISODate("2024-01-02T03:04:05Z"), n: NumberLong("9007199254740993"), d: NumberDecimal('1.10'), u: UUID("0e0d1c0e-7d6a-4b44-9c2f-0d8b5f0a9b1c"), re: /^ana/i, i: NumberInt(3) })`,
    );
    expect(command).toMatchObject({
      filter: {
        _id: { $oid: '665f00000000000000000001' },
        at: { $date: '2024-01-02T03:04:05.000Z' },
        n: { $numberLong: '9007199254740993' },
        d: { $numberDecimal: '1.10' },
        u: { $uuid: '0e0d1c0e-7d6a-4b44-9c2f-0d8b5f0a9b1c' },
        re: { $regularExpression: { pattern: '^ana', options: 'i' } },
        i: 3,
      },
    });
  });

  it('reads aggregate, distinct and the writes', () => {
    expect(parseMongoshStatement(`db.orders.aggregate([{ $match: { status: "paid" } }, { $group: { _id: "$customer_id", total: { $sum: "$total" } } }])`)).toMatchObject({ op: 'aggregate', pipeline: [{ $match: { status: 'paid' } }, { $group: { _id: '$customer_id' } }] });
    expect(parseMongoshStatement(`db.orders.distinct('status', { total: { $gt: 0 } })`)).toEqual({ op: 'distinct', collection: 'orders', field: 'status', filter: { total: { $gt: 0 } } });
    expect(parseMongoshStatement(`db.orders.insertMany([{ a: 1 }, { a: 2 },])`)).toMatchObject({ op: 'insert', documents: [{ a: 1 }, { a: 2 }] });
    expect(parseMongoshStatement(`db.orders.updateMany({ status: 'pending' }, { $set: { status: 'paid' } })`)).toMatchObject({ op: 'update', multi: true });
    expect(parseMongoshStatement(`db.orders.deleteOne({ _id: 4 })`)).toEqual({ op: 'delete', collection: 'orders', filter: { _id: 4 }, multi: false });
  });

  it('reads strings with escapes and keeps comments out', () => {
    expect(parseMongoshStatement(`// orders\ndb.orders.find({ note: 'it\\'s "fine"\\n', 'with space': -1 }) /* done */`)).toMatchObject({ filter: { note: `it's "fine"\n`, 'with space': -1 } });
  });

  it.each([
    ['const x = 1', /Unexpected "="/],
    ['db.orders.find({ a: 1 }', /ends too early/],
    ['db.orders.find().forEach(printjson)', /"printjson" is not a value here/],
    ['db.orders.find().explain()', /cannot follow find/],
    ['db.orders.aggregate({ $match: {} })', /expects a list of documents as argument 1/],
    ['db.orders.find({ a: eval("1") })', /eval\(\) is not supported/],
    ['db.orders.find({ a: toString() })', /toString\(\) is not supported/],
    ['db.orders.renameCollection("x")', /renameCollection\(\) is not supported/],
  ])('refuses %s with a clear message', (text, message) => {
    expect(() => parseMongoshStatement(text)).toThrow(message);
  });
});

describe('splitting mongosh', () => {
  it('splits at semicolons and line breaks, but keeps chained calls on the next line', () => {
    const text = 'db.a.find()\n  .sort({ x: 1 })\n  .limit(2)\ndb.b.countDocuments(); db.c.find({\n  y: 1\n})';
    expect(scanMongoshStatements(text).map((statement) => statement.text)).toEqual(['db.a.find()\n  .sort({ x: 1 })\n  .limit(2)', 'db.b.countDocuments()', 'db.c.find({\n  y: 1\n})']);
  });

  it('does not split inside strings or comments', () => {
    expect(scanMongoshStatements("db.a.find({ t: 'x;\\n' }) // ; db.b.drop()\ndb.c.find()")).toHaveLength(2);
  });
});

describe('classifying mongosh', () => {
  it.each([
    ['db.orders.find()', 'read'],
    ['db.orders.aggregate([{ $match: {} }])', 'read'],
    ['db.orders.distinct("status")', 'read'],
    ['db.orders.aggregate([{ $match: {} }, { $out: "copy" }])', 'write'],
    ['db.orders.insertOne({ a: 1 })', 'write'],
    ['db.orders.updateMany({ a: 1 }, { $set: { b: 2 } })', 'write'],
    ['db.orders.deleteMany({})', 'destructive'],
    ['db.orders.updateMany({}, { $set: { b: 2 } })', 'destructive'],
    ['db.orders.drop()', 'destructive'],
    ['this is not mongosh', 'write'],
  ])('counts %s as %s', (text, risk) => {
    expect(classifyMongosh(text).risk).toBe(risk);
  });

  it('takes the highest risk of every statement', () => {
    expect(classifyMongosh('db.a.find()\ndb.a.drop()')).toMatchObject({ risk: 'destructive', statementCount: 2 });
  });
});

describe('the language of each database', () => {
  it('reads SQL for relational drivers and mongosh for MongoDB', () => {
    expect(describeQueryLanguage('postgres')).toEqual({ editorLanguageId: 'sql', lineComment: '--' });
    expect(describeQueryLanguage('mongodb')).toEqual({ editorLanguageId: 'javascript', lineComment: '//' });
    expect(classifyQueryText('db.orders.find()', 'mongodb').risk).toBe('read');
    expect(classifyQueryText('DELETE FROM orders', 'postgres').risk).toBe('destructive');
    expect(scanQueryStatements('db.a.find()\ndb.b.find()', 'mongodb')).toHaveLength(2);
  });
});
