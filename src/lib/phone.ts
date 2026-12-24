/** "+91 98765 43210" from a stored 10-digit mobile number (with or without the country code). */
export const formatPhone = (raw: string) => {
  const d = raw.replace(/\D/g, "").slice(-10);
  return d.length === 10 ? `+91 ${d.slice(0, 5)} ${d.slice(5)}` : raw;
};
