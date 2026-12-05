import type { JsonValue } from '../../../../domain/database/model/JsonValue';

export interface MongoshCall {
  readonly method: string;
  readonly args: readonly JsonValue[];
  readonly position: number;
}

// db.<collection>.<method>(...) followed by chained calls, such as .sort() and .limit().
export interface MongoshStatement {
  readonly collection: string;
  readonly call: MongoshCall;
  readonly chain: readonly MongoshCall[];
}
