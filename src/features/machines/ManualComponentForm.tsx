import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import type { ComponentType } from "@/types/api";
import { machineKeys } from "./api";

const TYPES: ComponentType[] = [
  "PSU",
  "CASING",
  "MONITOR",
  "STORAGE",
  "RAM",
  "GPU",
  "CPU",
  "MOTHERBOARD",
  "BATTERY",
];
const selectCls =
  "h-9 rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** Form singkat tambah komponen manual (PSU, casing, monitor tanpa EDID, dll.) */
export function ManualComponentForm({
  machineId,
  onDone,
}: {
  machineId: string;
  onDone: () => void;
}) {
  const qc = useQueryClient();
  const [f, setF] = useState({
    type: "PSU" as ComponentType,
    manufacturer: "",
    model: "",
    capacity: "",
    serialNumber: "",
  });

  const add = useMutation({
    mutationFn: () =>
      api("/components", {
        method: "POST",
        body: {
          machineId,
          type: f.type,
          model: f.model.trim(),
          manufacturer: f.manufacturer.trim() || null,
          capacity: f.capacity.trim() || null,
          serialNumber: f.serialNumber.trim() || null,
        },
      }),
    onSuccess: () => {
      toast.success("Component added");
      void qc.invalidateQueries({ queryKey: machineKeys.detail(machineId) });
      void qc.invalidateQueries({
        queryKey: ["machines", "components-history", machineId],
      });
      onDone();
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <form
      className="mb-3 grid gap-2 rounded-lg border border-primary/30 bg-primary/5 p-3 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (f.model.trim()) add.mutate();
      }}
    >
      <select
        value={f.type}
        onChange={(e) => setF({ ...f, type: e.target.value as ComponentType })}
        className={selectCls}
      >
        {TYPES.map((t) => (
          <option key={t} value={t}>
            {t}
          </option>
        ))}
      </select>
      <Input
        value={f.manufacturer}
        onChange={(e) => setF({ ...f, manufacturer: e.target.value })}
        placeholder="Brand (e.g. Corsair)"
      />
      <Input
        value={f.model}
        onChange={(e) => setF({ ...f, model: e.target.value })}
        placeholder="Model (required)"
        autoFocus
      />
      <Input
        value={f.capacity}
        onChange={(e) => setF({ ...f, capacity: e.target.value })}
        placeholder="Capacity (e.g. 850 W)"
      />
      <Input
        value={f.serialNumber}
        onChange={(e) => setF({ ...f, serialNumber: e.target.value })}
        placeholder="Serial number"
      />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onDone}>
          Cancel
        </Button>
        <Button
          type="submit"
          size="sm"
          disabled={!f.model.trim() || add.isPending}
        >
          {add.isPending && <Loader2 className="size-3.5 animate-spin" />}
          Add
        </Button>
      </div>
    </form>
  );
}
