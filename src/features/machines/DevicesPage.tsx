import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  Download,
  Laptop,
  Loader2,
  Monitor,
  Plus,
  Search,
  Server,
  Users,
} from "lucide-react";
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
import { cn } from "@/lib/utils";
import { downloadUrl } from "@/lib/api";
import {
  displayStatus,
  shortCpu,
  shortGpu,
  timeAgo,
  TYPE_LABEL,
} from "@/lib/format";
import type { DeviceType, DisplayStatus, MachineListItem } from "@/types/api";
import { useMachines } from "./api";
import { AddDeviceForm } from "./AddDeviceForm";
import { ImportButton } from "./ImportButton";
import { useMe } from "@/features/auth/api";
import { can } from "@/lib/roles";
import { ROW_TINT, StatusBadge } from "./StatusBadge";
import { UsageBar } from "./UsageBar";

const STATUS_FILTERS: { key: DisplayStatus | "ALL"; label: string }[] = [
  { key: "ALL", label: "All" },
  { key: "ONLINE", label: "Online" },
  { key: "IDLE", label: "Idle" },
  { key: "OFFLINE", label: "Offline" },
  { key: "STANDALONE", label: "Standalone" },
];

const STATUS_ORDER: Record<DisplayStatus, number> = {
  ONLINE: 0,
  IDLE: 1,
  STANDALONE: 2,
  OFFLINE: 3,
};

function TypeIcon({ type }: { type: DeviceType }) {
  const Icon = type === "LAPTOP" ? Laptop : type === "PC" ? Monitor : Server;
  return <Icon className="size-3.5 shrink-0 text-muted-foreground" />;
}

const columns: ColumnDef<MachineListItem>[] = [
  {
    id: "status",
    header: "Status",
    accessorFn: (m) => STATUS_ORDER[displayStatus(m)],
    cell: ({ row }) => <StatusBadge status={displayStatus(row.original)} />,
    size: 110,
  },
  {
    id: "name",
    header: "Name",
    accessorFn: (m) => m.hostname.toLowerCase(),
    cell: ({ row }) => {
      const m = row.original;
      return (
        <div className="flex items-center gap-2">
          <TypeIcon type={m.type} />
          <div className="min-w-0">
            <div className="truncate font-medium">{m.hostname}</div>
            <div className="text-[11px] text-muted-foreground">
              {m.assetTag ?? "—"} · {TYPE_LABEL[m.type]}
            </div>
          </div>
        </div>
      );
    },
  },
  {
    id: "user",
    header: "User",
    accessorFn: (m) =>
      (m.employee?.name ?? m.sharedLabel ?? m.loggedInUser ?? "").toLowerCase(),
    cell: ({ row }) => {
      const m = row.original;
      if (m.isShared) {
        return (
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <Users className="size-3.5" /> {m.sharedLabel ?? "Shared"}
          </span>
        );
      }
      return (
        <div className="min-w-0">
          <div className="truncate">
            {m.employee?.name ?? (
              <span className="text-muted-foreground">Unassigned</span>
            )}
          </div>
          {m.loggedInUser && (
            <div className="truncate text-[11px] text-muted-foreground">
              login: {m.loggedInUser}
            </div>
          )}
        </div>
      );
    },
  },
  {
    id: "ip",
    header: "IP Address",
    accessorFn: (m) =>
      (m.ipAddress ?? "")
        .split(".")
        .map((p) => p.padStart(3, "0"))
        .join("."),
    cell: ({ row }) => (
      <span className="tabular font-mono text-xs">
        {row.original.ipAddress ?? "—"}
      </span>
    ),
  },
  {
    id: "cpuUsage",
    header: "CPU",
    accessorFn: (m) => m.metric?.cpuPercent ?? -1,
    cell: ({ row }) => (
      <UsageBar
        value={row.original.metric?.cpuPercent}
        muted={row.original.status === "OFFLINE"}
      />
    ),
  },
  {
    id: "ramUsage",
    header: "RAM",
    accessorFn: (m) => m.metric?.ramPercent ?? -1,
    cell: ({ row }) => (
      <UsageBar
        value={row.original.metric?.ramPercent}
        muted={row.original.status === "OFFLINE"}
      />
    ),
  },
  {
    id: "gpuUsage",
    header: "GPU",
    accessorFn: (m) => m.metric?.gpuPercent ?? -1,
    cell: ({ row }) => (
      <UsageBar
        value={row.original.metric?.gpuPercent}
        muted={row.original.status === "OFFLINE"}
      />
    ),
  },
  {
    id: "specs",
    header: "Specs",
    enableSorting: false,
    cell: ({ row }) => {
      const s = row.original.specs;
      const parts = [shortCpu(s.cpu), s.ram, shortGpu(s.gpu)].filter(Boolean);
      return parts.length ? (
        <span className="text-xs text-muted-foreground">
          {parts.join(" · ")}
        </span>
      ) : (
        <span className="text-xs text-muted-foreground">—</span>
      );
    },
  },
  {
    id: "lastSeen",
    header: "Last Seen",
    accessorFn: (m) =>
      new Date(
        (m.source === "EXPORT" ? m.exportedAt : m.lastSeenAt) ?? 0,
      ).getTime(),
    cell: ({ row }) => {
      const m = row.original;
      const iso = m.source === "EXPORT" ? m.exportedAt : m.lastSeenAt;
      return (
        <span className="text-xs text-muted-foreground">
          {m.source === "EXPORT" ? `Exported ${timeAgo(iso)}` : timeAgo(iso)}
        </span>
      );
    },
  },
];

export function DevicesPage() {
  const { data, isLoading, error } = useMachines();
  const { data: me } = useMe();
  const canWrite = !!me && can.writeInventory(me.role);
  const [addOpen, setAddOpen] = useState(false);
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<DisplayStatus | "ALL">("ALL");
  const [type, setType] = useState<DeviceType | "ALL">("ALL");
  const [sorting, setSorting] = useState<SortingState>([
    { id: "status", desc: false },
    { id: "name", desc: false },
  ]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { ALL: data?.length ?? 0 };
    for (const m of data ?? [])
      c[displayStatus(m)] = (c[displayStatus(m)] ?? 0) + 1;
    return c;
  }, [data]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data ?? []).filter((m) => {
      if (status !== "ALL" && displayStatus(m) !== status) return false;
      if (type !== "ALL" && m.type !== type) return false;
      if (!q) return true;
      return [
        m.hostname,
        m.assetTag,
        m.ipAddress,
        m.employee?.name,
        m.loggedInUser,
        m.sharedLabel,
        m.location,
        m.specs.cpu,
        m.specs.gpu,
      ]
        .filter(Boolean)
        .some((v) => v!.toLowerCase().includes(q));
    });
  }, [data, search, status, type]);

  const table = useReactTable({
    data: rows,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getRowId: (m) => m.id,
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Devices</h1>
          <p className="text-sm text-muted-foreground">
            Live status of every device in the office
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() =>
              downloadUrl("/export/machines", {
                type: type === "ALL" ? undefined : type,
              })
            }
          >
            <Download className="size-4" /> Export
          </Button>
          {canWrite && (
            <>
              <ImportButton />
              <Button onClick={() => setAddOpen(true)}>
                <Plus className="size-4" /> Add device
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Filter */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, IP, user, asset tag..."
            className="pl-9"
          />
        </div>

        <select
          value={type}
          onChange={(e) => setType(e.target.value as DeviceType | "ALL")}
          className="h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="ALL">All types</option>
          {Object.entries(TYPE_LABEL).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>

        <div className="flex flex-wrap gap-1">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setStatus(f.key)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                status === f.key
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-border text-muted-foreground hover:bg-accent",
              )}
            >
              {f.label}{" "}
              <span className="tabular opacity-70">{counts[f.key] ?? 0}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Tabel */}
      <div className="glass overflow-hidden rounded-xl">
        {isLoading ? (
          <div className="flex h-40 items-center justify-center">
            <Loader2 className="size-5 animate-spin text-primary" />
          </div>
        ) : error ? (
          <div className="p-6 text-sm text-destructive">{error.message}</div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map((hg) => (
                  <TableRow key={hg.id} className="hover:bg-transparent">
                    {hg.headers.map((h) => {
                      const sorted = h.column.getIsSorted();
                      return (
                        <TableHead
                          key={h.id}
                          onClick={
                            h.column.getCanSort()
                              ? h.column.getToggleSortingHandler()
                              : undefined
                          }
                          className={cn(
                            "whitespace-nowrap text-xs",
                            h.column.getCanSort() &&
                              "cursor-pointer select-none",
                          )}
                        >
                          <span className="inline-flex items-center gap-1">
                            {flexRender(
                              h.column.columnDef.header,
                              h.getContext(),
                            )}
                            {sorted === "asc" && <ArrowUp className="size-3" />}
                            {sorted === "desc" && (
                              <ArrowDown className="size-3" />
                            )}
                          </span>
                        </TableHead>
                      );
                    })}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={columns.length}
                      className="h-24 text-center text-sm text-muted-foreground"
                    >
                      No devices found
                    </TableCell>
                  </TableRow>
                ) : (
                  table.getRowModel().rows.map((row) => (
                    <TableRow
                      key={row.id}
                      onClick={() => navigate(`/devices/${row.original.id}`)}
                      className={cn(
                        "cursor-pointer",
                        ROW_TINT[displayStatus(row.original)],
                      )}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id} className="py-2.5">
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext(),
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        Showing {rows.length} of {data?.length ?? 0} devices · updates live
      </p>

      <AddDeviceForm open={addOpen} onClose={() => setAddOpen(false)} />
    </div>
  );
}
