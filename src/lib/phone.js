const FA = '۰۱۲۳۴۵۶۷۸۹', AR = '٠١٢٣٤٥٦٧٨٩';

export function toEnglishDigits(str = '') {
  return String(str).replace(/[۰-۹٠-٩]/g, (d) => {
    const i = FA.indexOf(d); if (i > -1) return i;
    const j = AR.indexOf(d); if (j > -1) return j;
    return d;
  });
}

export function normalizePhone(input = '') {
  let s = toEnglishDigits(input).replace(/[\s\-()]/g, '');
  if (s.startsWith('+98')) s = '0' + s.slice(3);
  else if (s.startsWith('0098')) s = '0' + s.slice(4);
  else if (s.startsWith('98') && s.length === 12) s = '0' + s.slice(2);
  else if (s.length === 10 && s.startsWith('9')) s = '0' + s;
  return s;
}

export const isValidIranMobile = (p) => /^09\d{9}$/.test(p);
