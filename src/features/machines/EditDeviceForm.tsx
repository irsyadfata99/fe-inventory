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
import type { DeviceType, MachineDetail } from "@/types/api";
import { machineKeys } from "./api";

const selectCls =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

function toForm(m: MachineDetail) {
  return {
    assetTag: m.assetTag ?? "",
    avicaId: m.avicaId ?? "",
    avicaPassword: "", // kosong = tidak diubah
    clearAvicaPassword: false,
    location: m.location ?? "",
    brand: m.brand ?? "",
    model: m.model ?? "",
    serialNumber: m.serialNumber ?? "",
    notes: m.notes ?? "",
    isShared: m.isShared,
    sharedLabel: m.sharedLabel ?? "",
    // khusus perangkat MANUAL
    hostname: m.hostname,
    type: m.type,
    ipAddress: m.ipAddress ?? "",
    macAddresses: m.interfaces.map((i) => i.macAddress).join(", "),
  };
}

export function EditDeviceForm({
  open,
  machine,
  canDelete,
  onClose,
}: {
  open: boolean;
  machine: MachineDetail;
  canDelete: boolean;
  onClose: () => void;
}) {
  const [f, setF] = useState(() => toForm(machine));
  const qc = useQueryClient();
  const navigate = useNavigate();
  const manual = machine.source === "MANUAL";

  useEffect(() => {
    if (open) setF(toForm(machine));
  }, [open, machine]);

  const nul = (v: string) => v.trim() || null;
  const save = useMutation({
    mutationFn: () =>
      api(`/machines/${machine.id}`, {
        method: "PATCH",
        body: {
          ...(f.assetTag.trim() ? { assetTag: f.assetTag.trim() } : {}),
          location: nul(f.location),
          avicaId: nul(f.avicaId),
          ...(f.clearAvicaPassword ? { avicaPassword: null } : f.avicaPassword ? { avicaPassword: f.avicaPassword } : {}),
          brand: nul(f.brand),
          model: nul(f.model),
          serialNumber: nul(f.serialNumber),
          notes: nul(f.notes),
          isShared: f.isShared,
          sharedLabel: f.isShared ? nul(f.sharedLabel) : null,
          ...(manual && {
            hostname: f.hostname.trim(),
            type: f.type,
            ipAddress: nul(f.ipAddress),
            macAddresses: f.macAddresses.split(/[\s,;]+/).map((m) => m.trim()).filter(Boolean),
          }),
        },
      }),
    onSuccess: () => {
      toast.success("Device updated");
      void qc.invalidateQueries({ queryKey: machineKeys.all });
      onClose();
    },
    onError: (e) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: () => api(`/machines/${machine.id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success(`${machine.hostname} deleted`);
      void qc.invalidateQueries({ queryKey: machineKeys.all });
      void qc.invalidateQueries({ queryKey: ["dashboard"] });
      navigate("/devices");
    },
    onError: (e) => toast.error(e.message),
  });

  const text = (key: keyof ReturnType<typeof toForm>, label: string, placeholder?: string) => (
    <div className="space-y-1.5">
      <Label htmlFor={`e-${key}`}>{label}</Label>
      <Input
        id={`e-${key}`}
        value={String(f[key])}
        placeholder={placeholder}
        onChange={(e) => setF({ ...f, [key]: e.target.value })}
      />
    </div>
  );

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-md">
        <div className="border-b border-border px-5 py-4">
          <SheetTitle>Edit {machine.hostname}</SheetTitle>
          {!manual && (
            <p className="mt-1 text-xs text-muted-foreground">Name, type, IP, OS and MAC are reported by the agent.</p>
          )}
        </div>

        <form
          className="flex-1 space-y-4 overflow-y-auto px-5 py-4"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate();
          }}
        >
          {manual && (
            <>
              {text("hostname", "Name")}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Type</Label>
                  <select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as DeviceType })} className={selectCls}>
                    {Object.entries(TYPE_LABEL).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
                {text("ipAddress", "IP address")}
              </div>
              {text("macAddresses", "MAC address (comma separated)")}
            </>
          )}

          <div className="grid grid-cols-2 gap-3">
            {text("assetTag", "Asset tag", "ME-PC-001")}
            {text("location", "Location", "Render Room")}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {text("brand", "Brand")}
            {text("model", "Model")}
          </div>
          {text("serialNumber", "Serial number")}

          <div className="space-y-3 rounded-lg border border-border p-3">
            <div className="text-sm font-medium">Remote (Avica)</div>
            {text("avicaId", "Avica ID", "e.g. 123 456 789")}
            <div className="space-y-1.5">
              <Label htmlFor="e-avicaPassword">Avica password</Label>
              <Input
                id="e-avicaPassword"
                type="password"
                autoComplete="new-password"
                value={f.avicaPassword}
                disabled={f.clearAvicaPassword}
                placeholder={machine.hasAvicaPassword ? "Leave blank to keep current" : "Not set"}
                onChange={(e) => setF({ ...f, avicaPassword: e.target.value })}
              />
              {machine.hasAvicaPassword && (
                <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={f.clearAvicaPassword}
                    onChange={(e) => setF({ ...f, clearAvicaPassword: e.target.checked, avicaPassword: "" })}
                  />
                  Remove saved password
                </label>
              )}
              <p className="text-[11px] text-muted-foreground">Stored encrypted. Every time it is shown, it is recorded in the audit log.</p>
            </div>
          </div>

          <div className="space-y-2 rounded-lg border border-border p-3">
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" checked={f.isShared} onChange={(e) => setF({ ...f, isShared: e.target.checked })} />
              Shared device (used by many people)
            </label>
            {f.isShared && text("sharedLabel", "Shared label", "e.g. Render Room PC 2")}
            {f.isShared && machine.assignments.some((a) => !a.endedAt) && (
              <p className="text-[11px] text-status-idle">Saving will end the current employee assignment.</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="e-notes">Notes</Label>
            <textarea
              id="e-notes"
              rows={3}
              value={f.notes}
              onChange={(e) => setF({ ...f, notes: e.target.value })}
              className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
          <button type="submit" hidden />
        </form>

        <div className="flex items-center gap-2 border-t border-border px-5 py-3">
          {canDelete && (
            <Button
              variant="ghost"
              className="text-destructive"
              disabled={remove.isPending}
              onClick={() =>
                window.confirm(`Delete ${machine.hostname}? Its components and history are removed too.`) && remove.mutate()
              }
            >
              Delete device
            </Button>
          )}
          <div className="flex-1" />
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => save.mutate()} disabled={save.isPending || (f.isShared && !f.sharedLabel.trim())}>
            {save.isPending && <Loader2 className="size-4 animate-spin" />}
            Save
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
