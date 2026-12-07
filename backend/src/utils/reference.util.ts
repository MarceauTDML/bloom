export type ReferencePrefix = 'OPP' | 'DEV' | 'PRJ' | 'TCK' | 'CTR' | 'CMP';

export function generateReference(
  prefix: ReferencePrefix,
  sequence: number,
  year: number = new Date().getUTCFullYear()
): string {
  const padded = String(Math.max(1, sequence)).padStart(4, '0');
  return `${prefix}-${year}-${padded}`;
}
