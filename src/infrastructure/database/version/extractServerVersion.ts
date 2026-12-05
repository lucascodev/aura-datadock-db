// Products built on another protocol report its version first: YugabyteDB says "PostgreSQL 11.2-YB-2.20…" and
// TiDB "8.0.11-TiDB-v7.5.0", RisingWave and Materialize likewise. Their own version comes after the marker; every
// other server's is the first number.
const OWN_VERSION_MARKERS = [/-YB-(\d+(?:\.\d+)+)/, /-TiDB-v(\d+(?:\.\d+)+)/, /CockroachDB \w* ?v(\d+(?:\.\d+)+)/, /-RisingWave-(\d+(?:\.\d+)+)/, /\(Materialize v?(\d+(?:\.\d+)+)\)/];
const FIRST_VERSION = /(\d+(?:\.\d+)+)/;

export function extractServerVersion(text: string): string | undefined {
  for (const marker of OWN_VERSION_MARKERS) {
    const match = marker.exec(text);
    if (match) {
      return match[1];
    }
  }
  return FIRST_VERSION.exec(text)?.[1];
}
