import { cn } from "@/lib/utils";

/** Bar pemakaian CPU/RAM/GPU. Warna berubah saat tinggi. */
export function UsageBar({
  value,
  muted,
}: {
  value: number | null | undefined;
  muted?: boolean;
}) {
  if (value === null || value === undefined || muted) {
    return <span className="text-xs text-muted-foreground">—</span>;
  }
  const v = Math.max(0, Math.min(100, value));
  const color =
    v >= 90
      ? "bg-destructive"
      : v >= 70
        ? "bg-status-idle"
        : "bg-status-online";
  return (
    <div className="flex min-w-24 items-center gap-2">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-700",
            color,
          )}
          style={{ width: `${v}%` }}
        />
      </div>
      <span className="tabular w-9 text-right text-xs text-muted-foreground">
        {Math.round(v)}%
      </span>
    </div>
  );
}
