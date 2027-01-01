const STATE_CODES = new Set([
  'AP', 'AR', 'AS', 'BR', 'CG', 'CH', 'DD', 'DL', 'DN', 'GA', 'GJ', 'HP', 'HR', 'JH', 'JK', 'KA', 'KL',
  'LA', 'LD', 'MH', 'ML', 'MN', 'MP', 'MZ', 'NL', 'OD', 'OR', 'PB', 'PY', 'RJ', 'SK', 'TG', 'TN', 'TR',
  'TS', 'UK', 'UP', 'WB', 'AN',
]);

const COMPANY_TYPES = new Set(['PLC', 'PTC', 'GOI', 'SGC', 'ULT', 'FLC', 'NPL', 'OPC', 'GAP', 'FTC', 'NIC']);

export function validateCin(cin = '') {
  const value = String(cin).toUpperCase().trim();
  if (!/^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/.test(value)) {
    return { valid: false, reason: 'not 21 characters in the CIN format' };
  }
  const state = value.slice(6, 8);
  const year = Number(value.slice(8, 12));
  const type = value.slice(12, 15);
  const issues = [];
  if (!STATE_CODES.has(state)) issues.push(`state code ${state} is not a known code`);
  if (year < 1850 || year > new Date().getFullYear()) issues.push(`incorporation year ${year} is not plausible`);
  if (!COMPANY_TYPES.has(type)) issues.push(`company type ${type} is not a known type`);
  return { valid: issues.length === 0, issues, state, year, type };
}

const CODE = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function codeValue(ch) {
  return CODE.indexOf(String(ch).toUpperCase());
}

export function validateGstin(gstin = '') {
  const value = String(gstin).toUpperCase().trim();
  if (!/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/.test(value)) {
    return { valid: false, reason: 'not 15 characters in the GSTIN format' };
  }
  let sum = 0;
  for (let i = 0; i < 14; i += 1) {
    const v = codeValue(value[i]);
    if (v < 0) return { valid: false, reason: 'contains a character outside A-Z and 0-9' };
    const factor = i % 2 === 0 ? 1 : 2;
    const p = v * factor;
    sum += Math.floor(p / 36) + (p % 36);
  }
  const checksum = (36 - (sum % 36)) % 36;
  const expected = CODE[checksum];
  if (expected !== value[14]) {
    return { valid: false, reason: `checksum digit should be ${expected}, found ${value[14]}` };
  }
  return { valid: true };
}
