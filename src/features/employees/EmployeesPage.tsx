import { useMemo, useState } from "react";
import { Link } from "react-router";
import { Download, Loader2, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { downloadUrl } from "@/lib/api";
import { can } from "@/lib/roles";
import { dateOnly } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { EmployeeListItem } from "@/types/api";
import { useMe } from "@/features/auth/api";
import { useMaster } from "@/features/master/api";
import { useEmployees } from "./api";
import { EmployeeForm } from "./EmployeeForm";

const selectCls =
  "h-9 rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function EmployeesPage() {
  const { data: me } = useMe();
  const canWrite = !!me && can.writeInventory(me.role);
  const { data, isLoading } = useEmployees();
  const departments = useMaster("departments");

  const [search, setSearch] = useState("");
  const [dept, setDept] = useState("");
  const [showInactive, setShowInactive] = useState(false);
  const [editing, setEditing] = useState<EmployeeListItem | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data ?? []).filter((e) => {
      if (!showInactive && !e.isActive) return false;
      if (dept && !e.departments.some((d) => d.id === dept)) return false;
      if (!q) return true;
      return [
        e.name,
        e.email,
        e.position?.name,
        e.assignments[0]?.machine.hostname,
      ].some((v) => v?.toLowerCase().includes(q));
    });
  }, [data, search, dept, showInactive]);

  const open = (e: EmployeeListItem | null) => {
    setEditing(e);
    setFormOpen(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Employees</h1>
          <p className="text-sm text-muted-foreground">Who uses which device</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() =>
              downloadUrl("/export/employees", {
                isActive: showInactive ? undefined : true,
              })
            }
          >
            <Download className="size-4" /> Export
          </Button>
          {canWrite && (
            <Button onClick={() => open(null)}>
              <Plus className="size-4" /> Add employee
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, device..."
            className="pl-9"
          />
        </div>
        <select
          value={dept}
          onChange={(e) => setDept(e.target.value)}
          className={selectCls}
        >
          <option value="">All departments</option>
          {departments.data?.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
          <input
            type="checkbox"
            checked={showInactive}
            onChange={(e) => setShowInactive(e.target.checked)}
          />
          Show inactive
        </label>
      </div>

      <div className="glass overflow-hidden rounded-xl">
        {isLoading ? (
          <div className="flex h-40 items-center justify-center">
            <Loader2 className="size-5 animate-spin text-primary" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="text-xs">Name</TableHead>
                  <TableHead className="text-xs">Group</TableHead>
                  <TableHead className="text-xs">Position</TableHead>
                  <TableHead className="text-xs">Level</TableHead>
                  <TableHead className="text-xs">Departments</TableHead>
                  <TableHead className="text-xs">Device</TableHead>
                  <TableHead className="text-xs">Joined</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="h-24 text-center text-sm text-muted-foreground"
                    >
                      No employees found
                    </TableCell>
                  </TableRow>
                ) : (
                  rows.map((e) => {
                    const device = e.assignments[0]?.machine;
                    return (
                      <TableRow
                        key={e.id}
                        onClick={canWrite ? () => open(e) : undefined}
                        className={cn(
                          canWrite && "cursor-pointer",
                          !e.isActive && "opacity-50",
                        )}
                      >
                        <TableCell>
                          <div className="font-medium">{e.name}</div>
                          <div className="text-[11px] text-muted-foreground">
                            {e.email ?? "No email"}
                          </div>
                        </TableCell>
                        <TableCell className="text-sm">
                          {e.group?.name ?? "—"}
                        </TableCell>
                        <TableCell className="text-sm">
                          {e.position?.name ?? "—"}
                        </TableCell>
                        <TableCell className="text-sm">
                          {e.level?.name ?? "—"}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {e.departments.map((d) => (
                              <span
                                key={d.id}
                                className="rounded bg-secondary px-1.5 py-0.5 text-[11px] text-secondary-foreground"
                              >
                                {d.name}
                              </span>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell onClick={(ev) => ev.stopPropagation()}>
                          {device ? (
                            <Link
                              to={`/devices/${device.id}`}
                              className="text-sm text-primary hover:underline"
                            >
                              {device.hostname}
                            </Link>
                          ) : (
                            <span className="text-sm text-muted-foreground">
                              —
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {dateOnly(e.joinDate)}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        {rows.length} employees{canWrite && " · click a row to edit"}
      </p>

      <EmployeeForm
        open={formOpen}
        employee={editing}
        onClose={() => setFormOpen(false)}
      />
    </div>
  );
}
