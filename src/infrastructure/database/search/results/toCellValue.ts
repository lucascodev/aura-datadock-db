// Values reach the grid, exports and charts as plain values; objects and arrays as their JSON text.
export function toCellValue(value: unknown): unknown {
  if (value === undefined || value === null) {
    return null;
  }
  return typeof value === 'object' ? JSON.stringify(value) : value;
}
