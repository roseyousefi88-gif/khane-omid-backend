// Normalize Iranian mobile numbers to a canonical 09xxxxxxxxx form.
// Accepts: 0912..., +98912..., 98912..., 912..., and Persian digits.

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';

export function toEnglishDigits(str = '') {
  return String(str).replace(/[۰-۹٠-٩]/g, (d) => {
    const fa = FA_DIGITS.indexOf(d);
    if (fa > -1) return fa;
    const ar = AR_DIGITS.indexOf(d);
    if (ar > -1) return ar;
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

export function isValidIranMobile(phone) {
  return /^09\d{9}$/.test(phone);
}
