import { useState } from "react";
import { Link } from "react-router";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Download, Loader2 } from "lucide-react";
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
import { api, downloadUrl } from "@/lib/api";
import { dateTime } from "@/lib/format";

interface AuditLog {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: Record<string, unknown> | null;
  ipAddress: string | null;
  createdAt: string;
  actor: { id: string; name: string; email: string } | null;
}

interface Page {
  items: AuditLog[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

const selectCls =
  "h-9 rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** Ringkas metadata jadi satu baris yang mudah dibaca */
function summary(m: Record<string, unknown> | null): string {
  if (!m) return "";
  const parts: string[] = [];
  for (const [k, v] of Object.entries(m)) {
    if (v === null || v === undefined || v === "") continue;
    if (Array.isArray(v)) {
      if (v.length) parts.push(`${k}: ${v.join(", ")}`);
    } else if (typeof v === "object") {
      parts.push(`${k}: ${JSON.stringify(v)}`);
    } else {
      parts.push(`${k}: ${String(v)}`);
    }
  }
  return parts.join(" · ");
}

function actorName(l: AuditLog) {
  if (l.actor) return l.actor.name;
  if (l.action.startsWith("agent.") || l.action === "component.changed")
    return "Agent";
  return "System";
}

export function AuditLogsPage() {
  const [page, setPage] = useState(1);
  const [action, setAction] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const filters = {
    action: action || undefined,
    from: from || undefined,
    to: to || undefined,
  };

  const actions = useQuery({
    queryKey: ["audit-logs", "actions"],
    queryFn: async () =>
      (await api<{ actions: string[] }>("/audit-logs/actions")).actions,
  });
  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["audit-logs", page, filters],
    queryFn: () =>
      api<Page>("/audit-logs", { query: { page, limit: 50, ...filters } }),
    placeholderData: keepPreviousData,
  });

  const resetPage =
    <T,>(fn: (v: T) => void) =>
    (v: T) => {
      fn(v);
      setPage(1);
    };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Audit Logs</h1>
          <p className="text-sm text-muted-foreground">
            Every change made in Inventory
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => downloadUrl("/export/audit-logs", filters)}
        >
          <Download className="size-4" /> Export
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <select
          value={action}
          onChange={(e) => resetPage(setAction)(e.target.value)}
          className={selectCls}
        >
          <option value="">All actions</option>
          {actions.data?.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
        <Input
          type="date"
          value={from}
          onChange={(e) => resetPage(setFrom)(e.target.value)}
          className="w-auto"
          aria-label="From"
        />
        <span className="text-sm text-muted-foreground">to</span>
        <Input
          type="date"
          value={to}
          onChange={(e) => resetPage(setTo)(e.target.value)}
          className="w-auto"
          aria-label="To"
        />
        {isFetching && !isLoading && (
          <Loader2 className="size-4 animate-spin text-primary" />
        )}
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
                  <TableHead className="text-xs">Time</TableHead>
                  <TableHead className="text-xs">By</TableHead>
                  <TableHead className="text-xs">Action</TableHead>
                  <TableHead className="text-xs">Details</TableHead>
                  <TableHead className="text-xs">IP</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data?.items.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="h-24 text-center text-sm text-muted-foreground"
                    >
                      No logs
                    </TableCell>
                  </TableRow>
                ) : (
                  data?.items.map((l) => (
                    <TableRow key={l.id}>
                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                        {dateTime(l.createdAt)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm">
                        {actorName(l)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <span className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[11px] text-secondary-foreground">
                          {l.action}
                        </span>
                      </TableCell>
                      <TableCell className="max-w-xl text-xs text-muted-foreground">
                        {l.entityType === "machine" && l.entityId ? (
                          <Link
                            to={`/devices/${l.entityId}`}
                            className="mr-1 text-primary hover:underline"
                          >
                            device
                          </Link>
                        ) : null}
                        <span className="break-words">
                          {summary(l.metadata)}
                        </span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-mono text-xs text-muted-foreground">
                        {l.ipAddress ?? "—"}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {data && (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            {data.pagination.total} entries · page {data.pagination.page} of{" "}
            {data.pagination.totalPages}
          </span>
          <div className="flex gap-1">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= data.pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
