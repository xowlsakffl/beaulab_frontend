import { CircleCheck, ClipboardCheck, ClipboardList, MessageSquareWarning } from "../../../icons";
import { cn } from "../../../lib/utils";

const appearances = {
  PENDING: { Icon: ClipboardList, color: "bg-blue-50 text-blue-500" },
  REVIEWING: { Icon: ClipboardCheck, color: "bg-orange-50 text-orange-500" },
  APPROVED: { Icon: CircleCheck, color: "bg-success-50 text-success-600" },
  REJECTED: { Icon: MessageSquareWarning, color: "bg-error-50 text-error-500" },
};

export function ReviewStatusIcon({ status, className }: { status: string; className?: string }) {
  const { Icon, color } = appearances[status as keyof typeof appearances] ?? appearances.PENDING;
  return (
    <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", color, className)}>
      <Icon className="size-[18px]" aria-hidden />
    </span>
  );
}
