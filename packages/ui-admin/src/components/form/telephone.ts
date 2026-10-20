const domesticPhonePatterns = [
  /^(02)([0-9]{3,4})([0-9]{4})$/,
  /^(050[0-9])([0-9]{4})([0-9]{4})$/,
  /^(01[016789]|0[3-6][1-5]|070|080)([0-9]{3,4})([0-9]{4})$/,
  /^(1[568][0-9]{2})([0-9]{4})$/,
];

export function formatTelephone(value?: string | null): string {
  const phone = value?.trim() ?? "";
  // Preserve international and unrecognized formats instead of guessing their grouping.
  if (!/^[0-9().\s-]+$/.test(phone)) return phone;
  const digits = phone.replace(/[().\s-]/g, "");
  for (const pattern of domesticPhonePatterns) {
    const match = digits.match(pattern);
    if (match) return match.slice(1).join("-");
  }
  return phone;
}
