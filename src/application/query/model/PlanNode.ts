// One step of a query plan, as estimated by the database. selfShare is the part of the total cost this step adds on
// its own, without its children, from 0 to 1.
export interface PlanNode {
  readonly operation: string;
  readonly relation?: string;
  readonly details: readonly string[];
  readonly estimatedRows?: number;
  readonly totalCost?: number;
  readonly selfShare: number;
  readonly children: readonly PlanNode[];
}
