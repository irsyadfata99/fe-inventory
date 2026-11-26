import { Fragment, useMemo, useState } from "react";
import { Link } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { EyeOff, Eye, Loader2, Plus, RefreshCw, Search } from "lucide-react";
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
import { api } from "@/lib/api";
import { can } from "@/lib/roles";
import { timeAgo, TYPE_LABEL } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useMe } from "@/features/auth/api";
import { machineKeys } from "@/features/machines/api";
import type { DeviceType } from "@/types/api";

interface NetworkDevice {
  id: string;
  macAddress: string;
  ipAddress: string;
  hostname: string | null;
  source: "DHCP" | "ARP";
  machineId: string | null;
  ignored: boolean;
  isRandomMac: boolean;
  firstSeenAt: string;
  lastSeenAt: string;
  machine: { id: string; hostname: string; type: DeviceType } | null;
}

type View = "unmatched" | "registered" | "ignored";

const VIEWS: { key: View; label: string }[] = [
  { key: "unmatched", label: "Not registered" },
  { key: "registered", label: "Registered" },
  { key: "ignored", label: "Ignored" },
];

const REGISTER_TYPES: DeviceType[] = [
  "NAS",
  "NETWORK",
  "SERVER",
  "PRINTER",
  "PC",
  "LAPTOP",
  "OTHER",
];

const selectCls =
  "h-9 rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

function ipSortKey(ip: string) {
  return ip
    .split(".")
    .map((p) => p.padStart(3, "0"))
    .join(".");
}

export function NetworkPage() {
  const { data: me } = useMe();
  const canWrite = !!me && can.writeInventory(me.role);
  const qc = useQueryClient();
  const [view, setView] = useState<View>("unmatched");
  const [showRandom, setShowRandom] = useState(false);
  const [search, setSearch] = useState("");
  const [registering, setRegistering] = useState<string | null>(null);
  const [form, setForm] = useState({
    type: "NAS" as DeviceType,
    hostname: "",
    location: "",
  });

  const { data, isLoading } = useQuery({
    queryKey: ["network", showRandom],
    queryFn: async () =>
      (
        await api<{ devices: NetworkDevice[] }>("/network", {
          query: { includeIgnored: true, includeRandom: showRandom },
        })
      ).devices,
  });

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ["network"] });
    void qc.invalidateQueries({ queryKey: ["dashboard"] });
    void qc.invalidateQueries({ queryKey: machineKeys.list() });
  };

  const sync = useMutation({
    mutationFn: () =>
      api<{ seen: number; matched: number; unmatched: number }>(
        "/network/sync",
        { method: "POST" },
      ),
    onSuccess: (r) => {
      toast.success(
        `Synced: ${r.seen} devices seen, ${r.unmatched} not registered`,
      );
      invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  const ignore = useMutation({
    mutationFn: (v: { id: string; ignored: boolean }) =>
      api(`/network/${v.id}`, {
        method: "PATCH",
        body: { ignored: v.ignored },
      }),
    onSuccess: invalidate,
    onError: (e) => toast.error(e.message),
  });

  const register = useMutation({
    mutationFn: (id: string) =>
      api<{ machine: { id: string; hostname: string; assetTag: string } }>(
        `/network/${id}/register`,
        {
          method: "POST",
          body: {
            type: form.type,
            ...(form.hostname.trim() ? { hostname: form.hostname.trim() } : {}),
            ...(form.location.trim() ? { location: form.location.trim() } : {}),
          },
        },
      ),
    onSuccess: (r) => {
      toast.success(
        `${r.machine.hostname} registered as ${r.machine.assetTag}`,
      );
      setRegistering(null);
      invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  const counts = useMemo(() => {
    const c = { unmatched: 0, registered: 0, ignored: 0 };
    for (const d of data ?? []) {
      if (d.ignored) c.ignored++;
      else if (d.machineId) c.registered++;
      else c.unmatched++;
    }
    return c;
  }, [data]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data ?? [])
      .filter((d) =>
        view === "ignored"
          ? d.ignored
          : view === "registered"
            ? !d.ignored && !!d.machineId
            : !d.ignored && !d.machineId,
      )
      .filter(
        (d) =>
          !q ||
          [d.hostname, d.ipAddress, d.macAddress].some((v) =>
            v?.toLowerCase().includes(q),
          ),
      )
      .sort((a, b) =>
        ipSortKey(a.ipAddress).localeCompare(ipSortKey(b.ipAddress)),
      );
  }, [data, view, search]);

  const openRegister = (d: NetworkDevice) => {
    setRegistering(d.id);
    setForm({ type: "NAS", hostname: d.hostname ?? "", location: "" });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Network</h1>
          <p className="text-sm text-muted-foreground">
            Devices seen by MikroTik (DHCP &amp; ARP) on the office LAN
          </p>
        </div>
        {canWrite && (
          <Button
            variant="outline"
            onClick={() => sync.mutate()}
            disabled={sync.isPending}
          >
            {sync.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <RefreshCw className="size-4" />
            )}
            Sync now
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search hostname, IP, MAC..."
            className="pl-9"
          />
        </div>
        <div className="flex gap-1">
          {VIEWS.map((v) => (
            <button
              key={v.key}
              onClick={() => setView(v.key)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                view === v.key
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-border text-muted-foreground hover:bg-accent",
              )}
            >
              {v.label}{" "}
              <span className="tabular opacity-70">{counts[v.key]}</span>
            </button>
          ))}
        </div>
        <label className="ml-auto flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
          <input
            type="checkbox"
            checked={showRandom}
            onChange={(e) => setShowRandom(e.target.checked)}
          />
          Show phones / random MAC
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
                  <TableHead className="text-xs">Hostname</TableHead>
                  <TableHead className="text-xs">IP Address</TableHead>
                  <TableHead className="text-xs">MAC</TableHead>
                  <TableHead className="text-xs">Source</TableHead>
                  <TableHead className="text-xs">Last seen</TableHead>
                  <TableHead className="text-right text-xs">
                    {view === "registered" ? "Device" : ""}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="h-24 text-center text-sm text-muted-foreground"
                    >
                      Nothing here
                    </TableCell>
                  </TableRow>
                ) : (
                  rows.map((d) => (
                    <Fragment key={d.id}>
                      <TableRow className={cn(d.ignored && "opacity-60")}>
                        <TableCell className="font-medium">
                          {d.hostname ?? (
                            <span className="text-muted-foreground">
                              Unknown
                            </span>
                          )}
                          {d.isRandomMac && (
                            <span className="ml-2 rounded bg-secondary px-1.5 text-[10px] text-secondary-foreground">
                              random MAC
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="tabular font-mono text-xs">
                          {d.ipAddress}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {d.macAddress}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {d.source}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {timeAgo(d.lastSeenAt)}
                        </TableCell>
                        <TableCell className="text-right">
                          {d.machine ? (
                            <Link
                              to={`/devices/${d.machine.id}`}
                              className="text-sm text-primary hover:underline"
                            >
                              {d.machine.hostname}
                            </Link>
                          ) : (
                            canWrite && (
                              <div className="flex justify-end gap-1">
                                {!d.ignored && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => openRegister(d)}
                                  >
                                    <Plus className="size-3.5" /> Register
                                  </Button>
                                )}
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() =>
                                    ignore.mutate({
                                      id: d.id,
                                      ignored: !d.ignored,
                                    })
                                  }
                                  title={
                                    d.ignored
                                      ? "Show again"
                                      : "Hide (phone, guest, etc.)"
                                  }
                                >
                                  {d.ignored ? (
                                    <Eye className="size-3.5" />
                                  ) : (
                                    <EyeOff className="size-3.5" />
                                  )}
                                  {d.ignored ? "Unignore" : "Ignore"}
                                </Button>
                              </div>
                            )
                          )}
                        </TableCell>
                      </TableRow>

                      {registering === d.id && (
                        <TableRow className="bg-primary/5 hover:bg-primary/5">
                          <TableCell colSpan={6}>
                            <div className="flex flex-wrap items-end gap-2">
                              <label className="space-y-1">
                                <span className="text-xs text-muted-foreground">
                                  Type
                                </span>
                                <select
                                  value={form.type}
                                  onChange={(e) =>
                                    setForm({
                                      ...form,
                                      type: e.target.value as DeviceType,
                                    })
                                  }
                                  className={cn(selectCls, "block")}
                                >
                                  {REGISTER_TYPES.map((t) => (
                                    <option key={t} value={t}>
                                      {TYPE_LABEL[t]}
                                    </option>
                                  ))}
                                </select>
                              </label>
                              <label className="space-y-1">
                                <span className="text-xs text-muted-foreground">
                                  Name
                                </span>
                                <Input
                                  value={form.hostname}
                                  onChange={(e) =>
                                    setForm({
                                      ...form,
                                      hostname: e.target.value,
                                    })
                                  }
                                  className="w-52"
                                />
                              </label>
                              <label className="space-y-1">
                                <span className="text-xs text-muted-foreground">
                                  Location
                                </span>
                                <Input
                                  value={form.location}
                                  onChange={(e) =>
                                    setForm({
                                      ...form,
                                      location: e.target.value,
                                    })
                                  }
                                  placeholder="e.g. Server Room"
                                  className="w-44"
                                />
                              </label>
                              <div className="ml-auto flex gap-2">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => setRegistering(null)}
                                >
                                  Cancel
                                </Button>
                                <Button
                                  size="sm"
                                  onClick={() => register.mutate(d.id)}
                                  disabled={register.isPending}
                                >
                                  {register.isPending && (
                                    <Loader2 className="size-3.5 animate-spin" />
                                  )}
                                  Register
                                </Button>
                              </div>
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </Fragment>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        PCs and laptops appear here until the agent is installed on them.
        Register infrastructure (NAS, switch, AP, server) so its online status
        is tracked.
      </p>
    </div>
  );
}
