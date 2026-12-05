/** The value of a key in the shape of its type, ready to be written with the commands of that type. */
export type KeyValue =
  | { readonly type: 'string'; readonly text: string }
  | { readonly type: 'hash'; readonly fields: Readonly<Record<string, string>> }
  | { readonly type: 'list'; readonly items: readonly string[] }
  | { readonly type: 'set'; readonly members: readonly string[] }
  | { readonly type: 'zset'; readonly scores: Readonly<Record<string, number>> }
  | { readonly type: 'ReJSON-RL'; readonly json: string };
