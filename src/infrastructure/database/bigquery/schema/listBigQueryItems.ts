import type { BigQueryClient } from '../client/BigQueryClient';

const PAGE_SIZE = '1000';

// Every item of a paged list of the API, such as the datasets of a project or the tables of a dataset.
export async function listBigQueryItems<T>(client: BigQueryClient, path: string, key: string): Promise<T[]> {
  const items: T[] = [];
  let pageToken: string | undefined;
  do {
    const query = new URLSearchParams({ maxResults: PAGE_SIZE, ...(pageToken ? { pageToken } : {}) });
    const page = await client.request<Record<string, unknown>>('GET', `${path}?${query}`);
    items.push(...((page[key] as T[] | undefined) ?? []));
    pageToken = page.nextPageToken as string | undefined;
  } while (pageToken);
  return items;
}
