import { describe, expect, it } from 'vitest';
import { describeQueryError } from '../../../../src/application/query/execution/describeQueryError';
import { locateErrorPosition } from '../../../../src/application/query/analysis/positions/locateErrorPosition';

describe('describeQueryError', () => {
  it('keeps the position and hint a PostgreSQL error carries', () => {
    const error = Object.assign(new Error('relation "customer" does not exist'), { position: '8', hint: 'Check the spelling.' });
    expect(describeQueryError(error)).toEqual({ message: 'relation "customer" does not exist', position: 8, hint: 'Check the spelling.' });
  });

  it('keeps only the message when the driver gives nothing else', () => {
    expect(describeQueryError(new Error('boom'))).toEqual({ message: 'boom' });
    expect(describeQueryError('plain text')).toEqual({ message: 'plain text' });
  });

  it('ignores a position that is not a positive whole number', () => {
    expect(describeQueryError(Object.assign(new Error('x'), { position: 'abc', hint: '  ' }))).toEqual({ message: 'x' });
  });
});

describe('locateErrorPosition', () => {
  it('points at the column of the offset on its line', () => {
    expect(locateErrorPosition("UPDATE customer SET tier = 'gold'", 8)).toEqual({ lineNumber: 1, lineText: "UPDATE customer SET tier = 'gold'", column: 7 });
  });

  it('counts lines in a statement that spans several', () => {
    expect(locateErrorPosition('SELECT *\r\nFROM ordrs\nWHERE id = 1', 16)).toEqual({ lineNumber: 2, lineText: 'FROM ordrs', column: 5 });
  });

  it('gives nothing for an offset outside the statement', () => {
    expect(locateErrorPosition('SELECT 1', 0)).toBeUndefined();
    expect(locateErrorPosition('SELECT 1', 99)).toBeUndefined();
  });
});
