import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export type MasterType = "groups" | "positions" | "levels" | "departments";

export interface MasterItem {
  id: string;
  name: string;
  createdAt: string;
  _count?: { employees: number };
}

export const MASTER_LABEL: Record<MasterType, string> = {
  groups: "Group",
  positions: "Position",
  levels: "Level",
  departments: "Department",
};

export const masterKey = (type: MasterType) => ["master", type] as const;

export function useMaster(type: MasterType) {
  return useQuery({
    queryKey: masterKey(type),
    queryFn: async () =>
      (await api<{ items: MasterItem[] }>(`/master/${type}`)).items,
    staleTime: 5 * 60_000,
  });
}

export function useMasterMutations(type: MasterType) {
  const qc = useQueryClient();
  const done = () => {
    void qc.invalidateQueries({ queryKey: masterKey(type) });
    void qc.invalidateQueries({ queryKey: ["employees"] });
  };
  return {
    create: useMutation({
      mutationFn: (name: string) =>
        api(`/master/${type}`, { method: "POST", body: { name } }),
      onSuccess: done,
    }),
    rename: useMutation({
      mutationFn: (v: { id: string; name: string }) =>
        api(`/master/${type}/${v.id}`, {
          method: "PATCH",
          body: { name: v.name },
        }),
      onSuccess: done,
    }),
    remove: useMutation({
      mutationFn: (id: string) =>
        api(`/master/${type}/${id}`, { method: "DELETE" }),
      onSuccess: done,
    }),
  };
}
