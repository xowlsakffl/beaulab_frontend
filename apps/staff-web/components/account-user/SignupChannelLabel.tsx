export function SignupChannelLabel({
  channel,
  label,
  inline = false,
}: {
  channel?: string | null;
  label?: string | null;
  inline?: boolean;
}) {
  return (
    <span className={inline ? "inline-flex items-baseline gap-1.5 whitespace-nowrap" : "inline-flex flex-col gap-0.5"}>
      <span>{channel === "EMAIL_NO_CONTACT" ? "이메일" : label || "-"}</span>
      {channel === "EMAIL_NO_CONTACT" ? (
        <span className="text-[11px] font-normal text-gray-400">연락처 미등록</span>
      ) : null}
    </span>
  );
}
