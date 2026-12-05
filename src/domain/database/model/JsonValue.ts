// Plain JSON. Typed values such as ObjectId or dates travel in Extended JSON form ({ "$oid": "..." }, { "$date": "..." }).
export type JsonValue = null | boolean | number | string | readonly JsonValue[] | { readonly [key: string]: JsonValue };
