// Images read yes, true and 1 as on, and leave the variable empty or set it to 0 or false for off.
export function isTruthyFlag(value: string | undefined): boolean {
  return value !== undefined && value !== '' && value !== '0' && value.toLowerCase() !== 'false' && value.toLowerCase() !== 'no';
}
