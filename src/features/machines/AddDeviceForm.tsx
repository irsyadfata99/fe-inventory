import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { api } from "@/lib/api";
import { TYPE_LABEL } from "@/lib/format";
import type { DeviceType } from "@/types/api";
import { machineKeys } from "./api";

const selectCls =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

const empty = {
  hostname: "",
  type: "SERVER" as DeviceType,
  ipAddress: "",
  macAddresses: "",
  brand: "",
  model: "",
  serialNumber: "",
  location: "",
  notes: "",
};

/** Tambah perangkat manual (server, MikroTik, printer, dll.) */
export function AddDeviceForm({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [f, setF] = useState(empty);
  const qc = useQueryClient();
  const navigate = useNavigate();
  useEffect(() => {
    if (open) setF(empty);
  }, [open]);

  const save = useMutation({
    mutationFn: () => {
      const opt = (v: string) => v.trim() || undefined;
      return api<{
        machine: { id: string; hostname: string; assetTag: string };
      }>("/machines", {
        method: "POST",
        body: {
          hostname: f.hostname.trim(),
          type: f.type,
          ipAddress: opt(f.ipAddress),
          macAddresses: f.macAddresses
            .split(/[\s,;]+/)
            .map((m) => m.trim())
            .filter(Boolean),
          brand: opt(f.brand),
          model: opt(f.model),
          serialNumber: opt(f.serialNumber),
          location: opt(f.location),
          notes: opt(f.notes),
        },
      });
    },
    onSuccess: (r) => {
      toast.success(`${r.machine.hostname} added as ${r.machine.assetTag}`);
      void qc.invalidateQueries({ queryKey: machineKeys.all });
      void qc.invalidateQueries({ queryKey: ["dashboard"] });
      onClose();
      navigate(`/devices/${r.machine.id}`);
    },
    onError: (e) => toast.error(e.message),
  });

  const field = (
    key: keyof typeof empty,
    label: string,
    placeholder?: string,
  ) => (
    <div className="space-y-1.5">
      <Label htmlFor={`d-${key}`}>{label}</Label>
      <Input
        id={`d-${key}`}
        value={f[key]}
        placeholder={placeholder}
        onChange={(e) => setF({ ...f, [key]: e.target.value })}
      />
    </div>
  );

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 p-0 sm:max-w-md"
      >
        <div className="border-b border-border px-5 py-4">
          <SheetTitle>Add device</SheetTitle>
          <p className="mt-1 text-xs text-muted-foreground">
            For devices without the agent: servers, NAS, MikroTik, switches,
            printers. PCs and laptops should use the agent.
          </p>
        </div>
        <form
          className="flex-1 space-y-4 overflow-y-auto px-5 py-4"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate();
          }}
        >
          {field("hostname", "Name", "e.g. ME_Jaringan")}
          <div className="space-y-1.5">
            <Label>Type</Label>
            <select
              value={f.type}
              onChange={(e) =>
                setF({ ...f, type: e.target.value as DeviceType })
              }
              className={selectCls}
            >
              {Object.entries(TYPE_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {field("ipAddress", "IP address", "18.18.18.x")}
            {field("location", "Location", "Server Room")}
          </div>
          <div className="space-y-1.5">
            {field("macAddresses", "MAC address", "AA:BB:CC:DD:EE:FF")}
            <p className="text-[11px] text-muted-foreground">
              Separate several with commas. Used to detect online status via
              MikroTik.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {field("brand", "Brand", "MikroTik")}
            {field("model", "Model", "CCR2004")}
          </div>
          {field("serialNumber", "Serial number")}
          {field("notes", "Notes")}
          <button type="submit" hidden />
        </form>
        <div className="flex justify-end gap-2 border-t border-border px-5 py-3">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={() => save.mutate()}
            disabled={save.isPending || !f.hostname.trim()}
          >
            {save.isPending && <Loader2 className="size-4 animate-spin" />}
            Add device
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
