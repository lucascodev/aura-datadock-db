export interface ProtectionItem {
  readonly label: string;
  readonly value: string;
  readonly tone: 'ok' | 'warn' | 'info' | 'neutral';
}
