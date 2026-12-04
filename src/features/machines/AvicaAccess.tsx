import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { Copy, Eye, EyeOff, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

function copy(text: string, label: string) {
  void navigator.clipboard.writeText(text);
  toast.success(`${label} copied`);
}

/**
 * ID & password remote Avica.
 * Password tidak pernah ikut dimuat; baru diambil saat klik "show" / "copy" (tercatat di audit log),
 * lalu disembunyikan lagi setelah 30 detik.
 */
export function AvicaAccess({
  machineId,
  avicaId,
  hasPassword = true,
  compact,
}: {
  machineId: string;
  avicaId: string | null;
  hasPassword?: boolean;
  compact?: boolean;
}) {
  const [password, setPassword] = useState<string | null>(null);

  const reveal = useMutation({
    mutationFn: async () =>
      (await api<{ password: string }>(`/machines/${machineId}/avica-password`, { method: "POST" })).password,
    onSuccess: setPassword,
    onError: (e) => toast.error(e.message),
  });

  useEffect(() => {
    if (!password) return;
    const t = setTimeout(() => setPassword(null), 30_000);
    return () => clearTimeout(t);
  }, [password]);

  if (!avicaId) return <span className="text-muted-foreground">—</span>;

  const copyPassword = async () => {
    const pw = password ?? (await reveal.mutateAsync().catch(() => null));
    if (pw) copy(pw, "Avica password");
  };

  const iconBtn = "rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground";

  return (
    <div className={cn("flex flex-col", compact ? "gap-0" : "gap-1")} onClick={(e) => e.stopPropagation()}>
      <div className="flex items-center gap-1">
        <span className={cn("tabular font-mono", compact ? "text-[11px]" : "text-sm")}>{avicaId}</span>
        <button type="button" className={iconBtn} onClick={() => copy(avicaId, "Avica ID")} title="Copy ID">
          <Copy className="size-3" />
        </button>
      </div>
      {hasPassword && (
        <div className="flex items-center gap-1">
          <span className={cn("font-mono text-muted-foreground", compact ? "text-[11px]" : "text-sm")}>
            {password ?? "••••••••"}
          </span>
          <button
            type="button"
            className={iconBtn}
            onClick={() => (password ? setPassword(null) : reveal.mutate())}
            title={password ? "Hide" : "Show password"}
            disabled={reveal.isPending}
          >
            {reveal.isPending ? (
              <Loader2 className="size-3 animate-spin" />
            ) : password ? (
              <EyeOff className="size-3" />
            ) : (
              <Eye className="size-3" />
            )}
          </button>
          <button type="button" className={iconBtn} onClick={() => void copyPassword()} title="Copy password">
            <Copy className="size-3" />
          </button>
        </div>
      )}
    </div>
  );
}
