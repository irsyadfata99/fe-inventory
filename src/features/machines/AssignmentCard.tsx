import { useState } from "react";
import { toast } from "sonner";
import { Loader2, UserMinus, UserPlus, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Section } from "@/components/layout/Section";
import { dateOnly } from "@/lib/format";
import type { MachineDetail } from "@/types/api";
import { useEmployees } from "@/features/employees/api";
import { useAssignMachine, useUnassignMachine } from "./api";

const ASSIGNABLE = ["PC", "LAPTOP"];

export function AssignmentCard({
  machine,
  canWrite,
}: {
  machine: MachineDetail;
  canWrite: boolean;
}) {
  const current = machine.assignments.find((a) => !a.endedAt);
  const past = machine.assignments.filter((a) => a.endedAt);
  const [picking, setPicking] = useState(false);
  const [employeeId, setEmployeeId] = useState("");
  const employees = useEmployees();
  const assign = useAssignMachine(machine.id);
  const unassign = useUnassignMachine(machine.id);

  const assignable = ASSIGNABLE.includes(machine.type) && !machine.isShared;
  // Karyawan aktif yang belum memegang perangkat lain (1 karyawan = 1 perangkat)
  const options = (employees.data ?? []).filter(
    (e) => e.isActive && e.assignments.length === 0,
  );

  const doAssign = async () => {
    try {
      await assign.mutateAsync(employeeId);
      toast.success("Device assigned");
      setPicking(false);
      setEmployeeId("");
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const doUnassign = async () => {
    try {
      await unassign.mutateAsync(undefined);
      toast.success("Device unassigned");
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  return (
    <Section title="Assigned to">
      {machine.isShared ? (
        <p className="flex items-center gap-2 text-sm">
          <Users className="size-4 text-muted-foreground" />
          Shared device:{" "}
          <span className="font-medium">{machine.sharedLabel ?? "—"}</span>
        </p>
      ) : !assignable ? (
        <p className="text-sm text-muted-foreground">
          Only PCs and laptops can be assigned to an employee.
        </p>
      ) : current ? (
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="font-medium">{current.employee.name}</div>
            <div className="text-xs text-muted-foreground">
              {current.employee.email ?? "No email"}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              Since {dateOnly(current.startedAt)}
              {current.assignedBy && ` · by ${current.assignedBy.name}`}
            </div>
          </div>
          {canWrite && (
            <Button
              variant="outline"
              size="sm"
              onClick={doUnassign}
              disabled={unassign.isPending}
            >
              {unassign.isPending ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <UserMinus className="size-3.5" />
              )}
              Unassign
            </Button>
          )}
        </div>
      ) : picking ? (
        <div className="space-y-2">
          <select
            value={employeeId}
            onChange={(e) => setEmployeeId(e.target.value)}
            className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="">Select employee…</option>
            {options.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
                {e.position ? ` (${e.position.name})` : ""}
              </option>
            ))}
          </select>
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={() => setPicking(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={doAssign}
              disabled={!employeeId || assign.isPending}
            >
              {assign.isPending && (
                <Loader2 className="size-3.5 animate-spin" />
              )}
              Assign
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-muted-foreground">Not assigned</span>
          {canWrite && (
            <Button size="sm" onClick={() => setPicking(true)}>
              <UserPlus className="size-3.5" /> Assign
            </Button>
          )}
        </div>
      )}

      {past.length > 0 && (
        <div className="mt-4 border-t border-border pt-3">
          <div className="mb-1 text-xs font-medium text-muted-foreground">
            History
          </div>
          <ul className="space-y-1 text-xs">
            {past.map((a) => (
              <li key={a.id} className="flex justify-between gap-2">
                <span>{a.employee.name}</span>
                <span className="text-muted-foreground">
                  {dateOnly(a.startedAt)} – {dateOnly(a.endedAt)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Section>
  );
}
