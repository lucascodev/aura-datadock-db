import { describe, expect, it } from 'vitest';
import { describeAccessMode } from '../../../../src/presentation/webview/table/layout/describeAccessMode';

describe('describeAccessMode', () => {
  it('allows writes when the connection is writable and the driver edits rows', () => {
    expect(describeAccessMode({ isReadOnly: false, isRowEditingSupported: true })).toEqual({ label: 'Writes allowed', tone: 'ok' });
  });

  it('marks the table as browse only when the driver cannot edit rows', () => {
    expect(describeAccessMode({ isReadOnly: false, isRowEditingSupported: false })).toEqual({ label: 'Browse only', tone: 'warn' });
  });

  it('prefers read-only, which also blocks writes from the SQL editor', () => {
    expect(describeAccessMode({ isReadOnly: true, isRowEditingSupported: false })).toEqual({ label: 'Read-only', tone: 'warn' });
    expect(describeAccessMode({ isReadOnly: true, isRowEditingSupported: true })).toEqual({ label: 'Read-only', tone: 'warn' });
  });
});
