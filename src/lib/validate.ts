/** Input rules. Tweak here and every form follows. */

// Letters from Latin (incl. accents), Devanagari … Malayalam blocks, plus spaces. No digits or symbols.
const LETTER = "A-Za-z\\u00C0-\\u024F\\u0900-\\u0DFF";
const NOT_NAME = new RegExp(`[^${LETTER}\\s]`, "g");
const NAME_OK = new RegExp(`^[${LETTER}]+(?: [${LETTER}]+)*$`);

/** Strips anything that isn't a letter or space as the user types. */
export const cleanName = (s: string) => s.replace(NOT_NAME, "").replace(/\s{2,}/g, " ").replace(/^\s+/, "");

export function nameError(s: string, what = "name"): string | null {
  const t = s.trim();
  if (t.length < 2) return `Enter the ${what}`;
  if (!NAME_OK.test(t)) return "Use letters only (no numbers or symbols)";
  return null;
}

/** Set to true to force every child to have an admission number. */
export const ADMISSION_REQUIRED = false;
export const ADMISSION_MIN = 4;
export const ADMISSION_MAX = 6;

/** Letters, digits and symbols (no spaces), upper-cased, capped at 6. */
export const cleanAdmission = (s: string) => s.replace(/[^\x21-\x7E]/g, "").toUpperCase().slice(0, ADMISSION_MAX);

export function admissionError(s: string): string | null {
  if (!s) return ADMISSION_REQUIRED ? "Enter the admission number" : null;
  if (s.length < ADMISSION_MIN || s.length > ADMISSION_MAX) return `Must be ${ADMISSION_MIN}–${ADMISSION_MAX} characters`;
  return null;
}
