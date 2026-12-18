export const I18N_EXTRA = {};
export const I18N_EXACT_ONLY = {};

const KHMER_DIGITS = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];

export function convertKhmerDigits(input) {
  if (input == null) return '';
  return String(input).replace(/\d/g, (d) => KHMER_DIGITS[Number(d)]);
}

