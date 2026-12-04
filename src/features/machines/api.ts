import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { MachineDetail, MachineListItem, Metric } from "@/types/api";
import { employeeKeys } from "@/features/employees/api";

export const machineKeys = {
  all: ["machines"] as const,
  list: () => ["machines", "list"] as const,
  detail: (id: string) => ["machines", "detail", id] as const,
  metrics: (id: string, hours: number) => ["machines", "metrics", id, hours] as const,
};

/** Semua perangkat (puluhan baris), filter dilakukan di client supaya update realtime tetap akurat */
export function useMachines() {
  return useQuery({
    queryKey: machineKeys.list(),
    queryFn: async () => (await api<{ machines: MachineListItem[] }>("/machines")).machines,
    refetchInterval: 60_000, // cadangan kalau SSE terputus
  });
}

export function useMachine(id: string) {
  return useQuery({
    queryKey: machineKeys.detail(id),
    queryFn: async () => (await api<{ machine: MachineDetail }>(`/machines/${id}`)).machine,
  });
}

export function useMachineMetrics(id: string, hours: number) {
  return useQuery({
    queryKey: machineKeys.metrics(id, hours),
    queryFn: async () =>
      (await api<{ metrics: Required<Metric>[] }>(`/machines/${id}/metrics`, { query: { hours } })).metrics,
    refetchInterval: 60_000,
  });
}

/** Mutasi umum untuk satu perangkat: refresh detail, daftar perangkat & karyawan */
function useMachineMutation<TVars>(id: string, fn: (vars: TVars) => Promise<unknown>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: machineKeys.detail(id) });
      void qc.invalidateQueries({ queryKey: machineKeys.list() });
      void qc.invalidateQueries({ queryKey: employeeKeys.all });
    },
  });
}

export const useAssignMachine = (id: string) =>
  useMachineMutation(id, (employeeId: string) =>
    api(`/machines/${id}/assign`, { method: "POST", body: { employeeId } }),
  );

export const useUnassignMachine = (id: string) =>
  useMachineMutation(id, () => api(`/machines/${id}/unassign`, { method: "POST" }));

export const useRegenerateToken = (id: string) =>
  useMachineMutation(id, () => api(`/machines/${id}/regenerate-token`, { method: "POST" }));

export const useWakeMachine = (id: string) =>
  useMachineMutation(id, () => api<{ hostname: string }>(`/machines/${id}/wake`, { method: "POST" }));

export function useWakeAllOffline() {
  return useMutation({
    mutationFn: () => api<{ woken: string[]; failed: string[] }>("/machines/wake-offline", { method: "POST" }),
  });
}
