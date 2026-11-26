import { cn } from "@/lib/utils";
import type { DisplayStatus } from "@/types/api";

const STYLE: Record<
  DisplayStatus,
  { label: string; dot: string; text: string }
> = {
  ONLINE: {
    label: "Online",
    dot: "bg-status-online",
    text: "text-status-online",
  },
  IDLE: { label: "Idle", dot: "bg-status-idle", text: "text-status-idle" },
  OFFLINE: {
    label: "Offline",
    dot: "bg-status-offline",
    text: "text-status-offline",
  },
  STANDALONE: {
    label: "Standalone",
    dot: "bg-status-standalone",
    text: "text-status-standalone",
  },
};

export function StatusBadge({
  status,
  className,
}: {
  status: DisplayStatus;
  className?: string;
}) {
  const s = STYLE[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-xs font-medium",
        s.text,
        className,
      )}
    >
      <span
        className={cn(
          "size-2 rounded-full",
          s.dot,
          status === "ONLINE" && "animate-pulse",
        )}
      />
      {s.label}
    </span>
  );
}

/** Warna latar baris tabel (tipis), mirip Deadline */
export const ROW_TINT: Record<DisplayStatus, string> = {
  ONLINE: "",
  IDLE: "",
  OFFLINE: "opacity-60",
  STANDALONE: "",
};
