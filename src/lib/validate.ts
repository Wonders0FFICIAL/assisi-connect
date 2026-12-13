/** Input rules. Tweak here and every form follows. */

/** Admission numbers look like 7089 or 7089P: four digits, optionally followed by one letter. Upper-cased as you type. */
export function cleanAdmission(s: string) {
  let out = "";
  for (const ch of s.toUpperCase()) {
    if (/\d/.test(ch) && out.length < 4) out += ch;
    else if (/[A-Z]/.test(ch) && out.length === 4) out += ch; // one trailing letter, only after the 4 digits
  }
  return out;
}
export function admissionError(s: string): string | null {
  if (!s) return "Enter the admission number";
  if (!/^\d{4}[A-Z]?$/.test(s)) return "Use 4 digits, optionally followed by a letter (like 7089 or 7089P)";
  return null;
}

/** Indian mobile number, 10 digits, formatted "98765 43210" as you type. */
export const cleanPhone = (s: string) => {
  const d = s.replace(/\D/g, "").slice(0, 10);
  return d.length > 5 ? `${d.slice(0, 5)} ${d.slice(5)}` : d;
};
export const phoneDigits = (s: string) => s.replace(/\D/g, "");
export const phoneError = (s: string): string | null => (phoneDigits(s).length === 10 ? null : "Enter the 10-digit mobile number");
