import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { EmployeeListItem } from "@/types/api";

export const employeeKeys = {
  all: ["employees"] as const,
  list: () => ["employees", "list"] as const,
};

export function useEmployees() {
  return useQuery({
    queryKey: employeeKeys.list(),
    queryFn: async () =>
      (await api<{ employees: EmployeeListItem[] }>("/employees")).employees,
  });
}

export interface EmployeeInput {
  name: string;
  email: string | null;
  groupId: string | null;
  positionId: string | null;
  levelId: string | null;
  departmentIds: string[];
  joinDate: string | null;
  isActive: boolean;
}

export function useEmployeeMutations() {
  const qc = useQueryClient();
  const done = () => {
    void qc.invalidateQueries({ queryKey: employeeKeys.all });
    void qc.invalidateQueries({ queryKey: ["master"] });
    void qc.invalidateQueries({ queryKey: ["dashboard"] });
  };
  return {
    create: useMutation({
      mutationFn: (body: EmployeeInput) =>
        api("/employees", { method: "POST", body }),
      onSuccess: done,
    }),
    update: useMutation({
      mutationFn: (v: { id: string; body: Partial<EmployeeInput> }) =>
        api(`/employees/${v.id}`, { method: "PATCH", body: v.body }),
      onSuccess: done,
    }),
    remove: useMutation({
      mutationFn: (id: string) => api(`/employees/${id}`, { method: "DELETE" }),
      onSuccess: done,
    }),
  };
}
