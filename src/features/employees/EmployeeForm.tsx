import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import type { EmployeeListItem } from "@/types/api";
import { useMaster } from "@/features/master/api";
import { useEmployeeMutations, type EmployeeInput } from "./api";

const selectCls =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

const empty: EmployeeInput = {
  name: "",
  email: null,
  groupId: null,
  positionId: null,
  levelId: null,
  departmentIds: [],
  joinDate: null,
  isActive: true,
};

function fromEmployee(e: EmployeeListItem): EmployeeInput {
  return {
    name: e.name,
    email: e.email,
    groupId: e.group?.id ?? null,
    positionId: e.position?.id ?? null,
    levelId: e.level?.id ?? null,
    departmentIds: e.departments.map((d) => d.id),
    joinDate: e.joinDate ? e.joinDate.slice(0, 10) : null,
    isActive: e.isActive,
  };
}

/** Panel samping untuk tambah / edit karyawan. employee=null -> tambah baru */
export function EmployeeForm({
  open,
  employee,
  onClose,
}: {
  open: boolean;
  employee: EmployeeListItem | null;
  onClose: () => void;
}) {
  const [form, setForm] = useState<EmployeeInput>(empty);
  const groups = useMaster("groups");
  const positions = useMaster("positions");
  const levels = useMaster("levels");
  const departments = useMaster("departments");
  const { create, update, remove } = useEmployeeMutations();
  const saving = create.isPending || update.isPending;

  useEffect(() => {
    if (open) setForm(employee ? fromEmployee(employee) : empty);
  }, [open, employee]);

  const set = <K extends keyof EmployeeInput>(k: K, v: EmployeeInput[K]) =>
    setForm((f) => ({ ...f, [k]: v }));
  const toggleDept = (id: string) =>
    set(
      "departmentIds",
      form.departmentIds.includes(id)
        ? form.departmentIds.filter((d) => d !== id)
        : [...form.departmentIds, id],
    );

  const submit = async () => {
    if (!form.name.trim()) {
      toast.error("Name is required");
      return;
    }
    const body = {
      ...form,
      name: form.name.trim(),
      email: form.email?.trim() || null,
    };
    try {
      if (employee) await update.mutateAsync({ id: employee.id, body });
      else await create.mutateAsync(body);
      toast.success(employee ? "Employee updated" : "Employee added");
      onClose();
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const del = async () => {
    if (!employee || !window.confirm(`Delete ${employee.name}?`)) return;
    try {
      await remove.mutateAsync(employee.id);
      toast.success("Employee deleted");
      onClose();
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 p-0 sm:max-w-md"
      >
        <div className="border-b border-border px-5 py-4">
          <SheetTitle>{employee ? "Edit employee" : "Add employee"}</SheetTitle>
        </div>

        <form
          className="flex-1 space-y-4 overflow-y-auto px-5 py-4"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="emp-name">Name</Label>
            <Input
              id="emp-name"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              autoFocus
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="emp-email">Email</Label>
            <Input
              id="emp-email"
              type="email"
              value={form.email ?? ""}
              onChange={(e) => set("email", e.target.value)}
              placeholder="name@motioneggstudios.com"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Group</Label>
              <select
                value={form.groupId ?? ""}
                onChange={(e) => set("groupId", e.target.value || null)}
                className={selectCls}
              >
                <option value="">—</option>
                {groups.data?.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label>Level</Label>
              <select
                value={form.levelId ?? ""}
                onChange={(e) => set("levelId", e.target.value || null)}
                className={selectCls}
              >
                <option value="">—</option>
                {levels.data?.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Position</Label>
            <select
              value={form.positionId ?? ""}
              onChange={(e) => set("positionId", e.target.value || null)}
              className={selectCls}
            >
              <option value="">—</option>
              {positions.data?.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label>Departments</Label>
            <div className="flex flex-wrap gap-1.5">
              {departments.data?.map((d) => {
                const on = form.departmentIds.includes(d.id);
                return (
                  <button
                    type="button"
                    key={d.id}
                    onClick={() => toggleDept(d.id)}
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-xs transition-colors",
                      on
                        ? "border-primary bg-primary/15 text-primary"
                        : "border-border text-muted-foreground hover:bg-accent",
                    )}
                  >
                    {d.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="emp-join">Join date</Label>
              <Input
                id="emp-join"
                type="date"
                value={form.joinDate ?? ""}
                onChange={(e) => set("joinDate", e.target.value || null)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <label className="flex h-9 cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => set("isActive", e.target.checked)}
                />
                Active
              </label>
            </div>
          </div>

          {employee?.assignments[0] && (
            <p className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
              Uses{" "}
              <span className="font-medium text-foreground">
                {employee.assignments[0].machine.hostname}
              </span>
              . Change it from the device page.
            </p>
          )}
          <button type="submit" hidden />
        </form>

        <div className="flex items-center gap-2 border-t border-border px-5 py-3">
          {employee && (
            <Button
              variant="ghost"
              className="text-destructive"
              onClick={() => void del()}
              disabled={remove.isPending}
            >
              Delete
            </Button>
          )}
          <div className="flex-1" />
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => void submit()} disabled={saving}>
            {saving && <Loader2 className="size-4 animate-spin" />}
            Save
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
