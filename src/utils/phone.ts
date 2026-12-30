/**
 * Cameroon phone numbers: +237 followed by 9 digits starting with 6 (mobile) or 2 (landline).
 * Accepts spaces, dashes, dots, brackets, a leading 00237 or 237, or the 9 digits alone, and
 * returns "+237XXXXXXXXX", or null if the number is not valid. Mirrors the server check.
 */
export function normalizeCameroonPhone(input: string): string | null {
  let digits = (input || '').trim().replace(/[\s\-.()]/g, '');
  if (digits.startsWith('+')) digits = digits.slice(1);
  else if (digits.startsWith('00')) digits = digits.slice(2);
  if (!/^\d+$/.test(digits)) return null;
  if (digits.length === 12 && digits.startsWith('237')) digits = digits.slice(3);
  if (!/^[26]\d{8}$/.test(digits)) return null;
  return `+237${digits}`;
}

/** The 10 regions of Cameroon, for the region field at checkout */
export const CAMEROON_REGIONS = [
  'Adamawa',
  'Centre',
  'East',
  'Far North',
  'Littoral',
  'North',
  'North-West',
  'South',
  'South-West',
  'West',
];
