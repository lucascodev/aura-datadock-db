export interface ContainerOrigin {
  readonly privatePort: number;
  readonly composeService?: string;
  readonly composeFile?: string;
}
