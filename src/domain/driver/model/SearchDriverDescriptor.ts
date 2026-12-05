import type { DriverDescriptorBase } from './DriverDescriptorBase';

// A search engine reached over its REST API: indexes of JSON documents, queried with requests written as in the
// Dev Tools console, such as GET /orders/_search.
export interface SearchDriverDescriptor extends DriverDescriptorBase {
  readonly dataModel: 'search';
}
