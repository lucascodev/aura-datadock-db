// The path of an endpoint of an index, with the index and document ids escaped as path segments.
export function searchPath(index: string, endpoint: string, id?: string): string {
  const path = `/${encodeURIComponent(index)}/${endpoint}`;
  return id === undefined ? path : `${path}/${encodeURIComponent(id)}`;
}
