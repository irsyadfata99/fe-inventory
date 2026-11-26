import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { Copy, ExternalLink, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Section } from "@/components/layout/Section";
import type { MachineDetail } from "@/types/api";
import { useRegenerateToken } from "./api";

export const publicAssetUrl = (token: string) =>
  `${window.location.origin}/a/${token}`;

export function QrCard({
  machine,
  canWrite,
}: {
  machine: MachineDetail;
  canWrite: boolean;
}) {
  const regen = useRegenerateToken(machine.id);
  if (!machine.publicToken) {
    return (
      <Section title="Sticker QR">
        <p className="text-sm text-muted-foreground">No public link yet.</p>
      </Section>
    );
  }
  const url = publicAssetUrl(machine.publicToken);

  const doRegen = async () => {
    if (
      !window.confirm(
        "Create a new link? The QR on the current sticker will stop working.",
      )
    )
      return;
    try {
      await regen.mutateAsync(undefined);
      toast.success("New link created, print a new sticker");
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  return (
    <Section title="Sticker QR">
      <div className="flex items-center gap-4">
        <div className="rounded-lg bg-white p-2">
          <QRCodeSVG value={url} size={104} level="M" />
        </div>
        <div className="min-w-0 space-y-2">
          <div className="font-mono text-lg font-semibold tracking-wide">
            {machine.assetTag ?? "—"}
          </div>
          <div className="truncate text-xs text-muted-foreground">{url}</div>
          <div className="flex flex-wrap gap-1">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                void navigator.clipboard.writeText(url);
                toast.success("Link copied");
              }}
            >
              <Copy className="size-3.5" /> Copy
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => window.open(url, "_blank", "noopener")}
            >
              <ExternalLink className="size-3.5" /> Open
            </Button>
            {canWrite && (
              <Button
                size="sm"
                variant="ghost"
                onClick={doRegen}
                disabled={regen.isPending}
              >
                <RefreshCw className="size-3.5" /> New link
              </Button>
            )}
          </div>
        </div>
      </div>
    </Section>
  );
}
