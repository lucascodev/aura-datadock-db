import type { DriverId } from '../../../domain/driver/model/DriverId';
import { getDriver } from '../../../drivers/catalog/getDriver';
import type { DataModelRules } from '../model/DataModelRules';
import { documentRules } from '../rules/documentRules';
import { keyValueRules } from '../rules/keyValueRules';
import { relationalRules } from '../rules/relationalRules';
import { searchRules } from '../rules/searchRules';

// Without a driver, as for a SQL file not bound to any connection, the rules of SQL apply.
export function getDataModelRules(kind?: DriverId): DataModelRules {
  if (!kind) {
    return relationalRules();
  }
  const { dataModel } = getDriver(kind);
  switch (dataModel) {
    case 'relational':
      return relationalRules();
    case 'document':
      return documentRules();
    case 'search':
      return searchRules();
    case 'keyValue':
      return keyValueRules();
  }
}
