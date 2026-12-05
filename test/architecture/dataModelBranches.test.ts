import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { listSourceFiles, toSourcePath } from '../fixtures/sourceTree';

// A way of storing data is added with one set of rules, so no code outside the registries may branch on it by name.
const DATA_MODEL_BRANCH = /dataModel\s*[!=]==\s*'(document|search|keyValue)'/;
const REGISTRIES = ['drivers/dataModel/', 'application/dataModels/'];

describe('data model branches', () => {
  it('compares a driver with a non-relational data model only in the registries', () => {
    const offenders = listSourceFiles()
      .map((file) => ({ path: toSourcePath(file), text: readFileSync(file, 'utf8') }))
      .filter(({ path, text }) => !REGISTRIES.some((registry) => path.startsWith(registry)) && DATA_MODEL_BRANCH.test(text))
      .map(({ path }) => path);
    expect(offenders).toEqual([]);
  });
});
