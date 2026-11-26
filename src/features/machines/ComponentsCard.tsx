import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Cpu,
  HardDrive,
  MemoryStick,
  Monitor,
  Battery,
  CircuitBoard,
  Box,
  Zap,
  Layers,
  Plus,
  StickyNote,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ManualComponentForm } from "./ManualComponentForm";
import { machineKeys } from "./api";
import { Section } from "@/components/layout/Section";
import { api } from "@/lib/api";
import { dateOnly } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Component, ComponentType } from "@/types/api";

const ICON: Record<ComponentType, typeof Cpu> = {
  CPU: Cpu,
  MOTHERBOARD: CircuitBoard,
  RAM: MemoryStick,
  STORAGE: HardDrive,
  GPU: Layers,
  PSU: Zap,
  CASING: Box,
  MONITOR: Monitor,
  BATTERY: Battery,
};

const ORDER: ComponentType[] = [
  "CPU",
  "MOTHERBOARD",
  "RAM",
  "GPU",
  "STORAGE",
  "MONITOR",
  "BATTERY",
  "PSU",
  "CASING",
];

function specText(c: Component): string | null {
  const s = c.specs ?? {};
  const bits: string[] = [];
  if (s.cores) bits.push(`${s.cores}C/${s.threads}T`);
  if (s.maxClockMHz)
    bits.push(`${(Number(s.maxClockMHz) / 1000).toFixed(1)} GHz`);
  if (s.speedMHz) bits.push(`${s.speedMHz} MHz`);
  if (s.healthPercent !== undefined) bits.push(`health ${s.healthPercent}%`);
  if (s.systemModel) bits.push(String(s.systemModel));
  return bits.length ? bits.join(" · ") : null;
}

export function ComponentsCard({
  machineId,
  active,
  canWrite,
}: {
  machineId: string;
  active: Component[];
  canWrite: boolean;
}) {
  const [showHistory, setShowHistory] = useState(false);
  const [adding, setAdding] = useState(false);
  const qc = useQueryClient();
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: machineKeys.detail(machineId) });
    void qc.invalidateQueries({
      queryKey: ["machines", "components-history", machineId],
    });
  };
  const remove = useMutation({
    mutationFn: (id: string) => api(`/components/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Component removed (kept in history)");
      refresh();
    },
    onError: (e) => toast.error(e.message),
  });
  const note = useMutation({
    mutationFn: (v: { id: string; notes: string | null }) =>
      api(`/components/${v.id}`, { method: "PATCH", body: { notes: v.notes } }),
    onSuccess: refresh,
    onError: (e) => toast.error(e.message),
  });
  const editNote = (c: Component) => {
    const v = window.prompt(`Note for ${c.model}`, c.notes ?? "");
    if (v !== null) note.mutate({ id: c.id, notes: v.trim() || null });
  };
  const history = useQuery({
    queryKey: ["machines", "components-history", machineId],
    queryFn: async () =>
      (
        await api<{ components: Component[] }>("/components", {
          query: { machineId, includeRemoved: true },
        })
      ).components,
    enabled: showHistory,
  });

  const list = showHistory ? (history.data ?? []) : active;
  const sorted = [...list].sort(
    (a, b) =>
      ORDER.indexOf(a.type) - ORDER.indexOf(b.type) ||
      (a.slot ?? "").localeCompare(b.slot ?? ""),
  );

  return (
    <Section
      title={showHistory ? "Components (with history)" : "Components"}
      action={
        <div className="flex items-center gap-3">
          {canWrite && !adding && (
            <button
              onClick={() => setAdding(true)}
              className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
            >
              <Plus className="size-3" /> Add
            </button>
          )}
          <button
            onClick={() => setShowHistory((v) => !v)}
            className="text-xs text-primary hover:underline"
          >
            {showHistory ? "Hide history" : "Show history"}
          </button>
        </div>
      }
    >
      {adding && (
        <ManualComponentForm
          machineId={machineId}
          onDone={() => setAdding(false)}
        />
      )}
      {sorted.length === 0 ? (
        <p className="text-sm text-muted-foreground">No components recorded</p>
      ) : (
        <ul className="divide-y divide-border">
          {sorted.map((c) => {
            const Icon = ICON[c.type];
            const extra = specText(c);
            return (
              <li
                key={c.id}
                className={cn(
                  "group flex gap-3 py-2.5",
                  c.removedAt && "opacity-50",
                )}
              >
                <Icon className="mt-0.5 size-4 shrink-0 text-primary" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="text-sm font-medium">{c.model}</span>
                    {c.capacity && (
                      <span className="text-xs text-muted-foreground">
                        {c.capacity}
                      </span>
                    )}
                    {c.source === "MANUAL" && (
                      <span className="rounded bg-secondary px-1.5 text-[10px] text-secondary-foreground">
                        manual
                      </span>
                    )}
                    {c.removedAt && (
                      <span className="rounded bg-destructive/15 px-1.5 text-[10px] text-destructive">
                        removed {dateOnly(c.removedAt)}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {[
                      c.manufacturer,
                      c.slot,
                      extra,
                      c.serialNumber && `SN ${c.serialNumber}`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </div>
                  {c.notes && (
                    <div className="mt-0.5 text-xs italic text-muted-foreground">
                      {c.notes}
                    </div>
                  )}
                </div>
                {canWrite && !c.removedAt && (
                  <div className="flex shrink-0 opacity-0 transition-opacity group-hover:opacity-100">
                    <Button
                      size="icon"
                      variant="ghost"
                      className="size-7"
                      onClick={() => editNote(c)}
                      aria-label="Edit note"
                    >
                      <StickyNote className="size-3.5" />
                    </Button>
                    {c.source === "MANUAL" && (
                      <Button
                        size="icon"
                        variant="ghost"
                        className="size-7 text-destructive"
                        onClick={() =>
                          window.confirm(`Remove ${c.model}?`) &&
                          remove.mutate(c.id)
                        }
                        aria-label="Remove"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Section>
  );
}
