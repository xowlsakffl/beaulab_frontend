export function formatMobilePhone(value?: string | null): string {
  const phone = value?.trim() ?? "";
  if (!/^(010[0-9]{8}|010-[0-9]{4}-[0-9]{4})$/.test(phone)) return phone;
  return phone.replaceAll("-", "").replace(/^(010)([0-9]{4})([0-9]{4})$/, "$1-$2-$3");
}
