export function toSqlServerString(text: string): string {
  return `N'${text.replace(/'/g, "''")}'`;
}
