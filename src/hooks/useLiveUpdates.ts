import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { machineKeys } from "@/features/machines/api";
import type { MachineListItem, MachineStatus, Metric } from "@/types/api";

interface MachineUpdate {
  id: string;
  status: MachineStatus;
  lastSeenAt?: string;
  ipAddress?: string | null;
  loggedInUser?: string | null;
  metric?: Metric;
}

/**
 * Dengarkan SSE /api/events dan perbarui cache React Query,
 * supaya tabel perangkat berubah tanpa refresh (seperti Deadline Monitor).
 */
export function useLiveUpdates(enabled: boolean) {
  const qc = useQueryClient();

  useEffect(() => {
    if (!enabled) return;
    const es = new EventSource("/api/events", { withCredentials: true });

    const patch = (u: MachineUpdate) =>
      qc.setQueryData<MachineListItem[]>(machineKeys.list(), (old) =>
        old?.map((m) =>
          m.id !== u.id
            ? m
            : {
                ...m,
                status: u.status,
                ...(u.lastSeenAt !== undefined && { lastSeenAt: u.lastSeenAt }),
                ...(u.ipAddress !== undefined && { ipAddress: u.ipAddress }),
                ...(u.loggedInUser !== undefined && {
                  loggedInUser: u.loggedInUser,
                }),
                ...(u.metric && {
                  metric: { ...u.metric, createdAt: u.lastSeenAt },
                }),
              },
        ),
      );

    const onUpdate = (e: MessageEvent) => {
      const u = JSON.parse(e.data) as MachineUpdate;
      // perangkat baru (belum ada di cache) -> ambil ulang daftar
      const known = qc
        .getQueryData<MachineListItem[]>(machineKeys.list())
        ?.some((m) => m.id === u.id);
      if (known) patch(u);
      else void qc.invalidateQueries({ queryKey: machineKeys.list() });
    };
    const onStatus = (e: MessageEvent) => {
      patch(JSON.parse(e.data) as MachineUpdate);
      void qc.invalidateQueries({ queryKey: ["dashboard"] });
    };
    const onComponents = (e: MessageEvent) => {
      const { machineId } = JSON.parse(e.data) as { machineId: string };
      void qc.invalidateQueries({ queryKey: machineKeys.list() });
      void qc.invalidateQueries({ queryKey: machineKeys.detail(machineId) });
    };
    const onNetwork = () => {
      void qc.invalidateQueries({ queryKey: ["network"] });
      void qc.invalidateQueries({ queryKey: ["dashboard"] });
    };

    es.addEventListener("machine.update", onUpdate);
    es.addEventListener("machine.status", onStatus);
    es.addEventListener("component.changed", onComponents);
    es.addEventListener("network.sync", onNetwork);
    return () => es.close();
  }, [enabled, qc]);
}
