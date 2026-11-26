import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Cpu,
  Loader2,
  Monitor,
  Network,
  UserX,
  Users,
} from "lucide-react";
import type { ReactNode } from "react";
import { Section } from "@/components/layout/Section";
import { api } from "@/lib/api";
import { timeAgo, TYPE_LABEL } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useMe } from "@/features/auth/api";
import { useMachines } from "@/features/machines/api";
import type { DeviceType, MachineSource, MachineStatus } from "@/types/api";

interface DashboardData {
  devices: {
    total: number;
    byType: Record<DeviceType, number>;
    byStatus: Record<MachineStatus, number>;
    bySource: Record<MachineSource, number>;
    standalone: number;
    shared: number;
  };
  network: { unmatched: number };
  employees: { active: number; withDevice: number; withoutDevice: number };
  recentComponentChanges: {
    id: string;
    action: string;
    entityId: string | null;
    metadata: {
      hostname?: string;
      added?: string[];
      removed?: string[];
      type?: string;
      model?: string;
    } | null;
    createdAt: string;
  }[];
}

function Stat({
  label,
  value,
  hint,
  icon,
  tone,
  to,
}: {
  label: string;
  value: number | string;
  hint?: string;
  icon: ReactNode;
  tone?: string;
  to?: string;
}) {
  const body = (
    <div
      className={cn(
        "glass h-full rounded-xl p-4 transition-colors",
        to && "hover:border-primary/40",
      )}
    >
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        {label}
        <span className={tone ?? "text-primary"}>{icon}</span>
      </div>
      <div className={cn("tabular mt-2 text-3xl font-semibold", tone)}>
        {value}
      </div>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
  return to ? <Link to={to}>{body}</Link> : body;
}

function changeText(c: DashboardData["recentComponentChanges"][number]) {
  const m = c.metadata ?? {};
  if (c.action === "component.changed") {
    const parts = [
      ...(m.added ?? []).map((x) => `+ ${x}`),
      ...(m.removed ?? []).map((x) => `− ${x}`),
    ];
    return parts.join(", ");
  }
  const verb = c.action === "component.add" ? "Added" : "Removed";
  return `${verb} ${m.type ?? ""} ${m.model ?? ""}`.trim();
}

export function DashboardPage() {
  const { data: me } = useMe();
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => api<DashboardData>("/dashboard"),
    refetchInterval: 60_000,
  });
  const { data: machines } = useMachines();
  const hostnameById = new Map((machines ?? []).map((m) => [m.id, m.hostname]));

  if (isLoading || !data) {
    return (
      <div className="flex h-60 items-center justify-center">
        <Loader2 className="size-6 animate-spin text-primary" />
      </div>
    );
  }

  const d = data.devices;
  const monitored = d.byStatus.ONLINE + d.byStatus.IDLE + d.byStatus.OFFLINE;
  const types = (Object.entries(d.byType) as [DeviceType, number][])
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1]);
  const maxType = Math.max(1, ...types.map(([, n]) => n));

  // Status bar: proporsi online / idle / offline / standalone
  const segments = [
    { key: "Online", n: d.byStatus.ONLINE, cls: "bg-status-online" },
    { key: "Idle", n: d.byStatus.IDLE, cls: "bg-status-idle" },
    { key: "Offline", n: d.byStatus.OFFLINE, cls: "bg-status-offline" },
    { key: "Standalone", n: d.standalone, cls: "bg-status-standalone" },
  ];
  const segTotal = Math.max(
    1,
    segments.reduce((s, x) => s + x.n, 0),
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">
          Welcome back, {me?.name.split(" ")[0]}
        </h1>
        <p className="text-sm text-muted-foreground">
          Overview of office assets
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label="Total devices"
          value={d.total}
          hint={`${d.shared} shared`}
          icon={<Monitor className="size-4" />}
          to="/devices"
        />
        <Stat
          label="Online now"
          value={d.byStatus.ONLINE + d.byStatus.IDLE}
          hint={`of ${monitored} monitored`}
          icon={<Cpu className="size-4" />}
          tone="text-status-online"
          to="/devices"
        />
        <Stat
          label="Employees without device"
          value={data.employees.withoutDevice}
          hint={`${data.employees.withDevice} of ${data.employees.active} have one`}
          icon={<UserX className="size-4" />}
          tone={data.employees.withoutDevice ? "text-status-idle" : undefined}
          to="/employees"
        />
        <Stat
          label="Unregistered on network"
          value={data.network.unmatched}
          hint="seen by MikroTik, no agent"
          icon={<Network className="size-4" />}
          tone={data.network.unmatched ? "text-status-idle" : undefined}
          to="/network"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Device status">
          <div className="flex h-3 overflow-hidden rounded-full bg-muted">
            {segments.map((s) =>
              s.n ? (
                <div
                  key={s.key}
                  className={s.cls}
                  style={{ width: `${(s.n / segTotal) * 100}%` }}
                  title={`${s.key}: ${s.n}`}
                />
              ) : null,
            )}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
            {segments.map((s) => (
              <div key={s.key} className="flex items-center gap-2">
                <span className={cn("size-2.5 rounded-full", s.cls)} />
                <span className="text-muted-foreground">{s.key}</span>
                <span className="tabular ml-auto font-medium">{s.n}</span>
              </div>
            ))}
          </div>

          <div className="mt-6 space-y-2">
            <div className="text-xs font-medium text-muted-foreground">
              By type
            </div>
            {types.length === 0 ? (
              <p className="text-sm text-muted-foreground">No devices yet</p>
            ) : (
              types.map(([t, n]) => (
                <div key={t} className="flex items-center gap-3 text-sm">
                  <span className="w-20 text-muted-foreground">
                    {TYPE_LABEL[t]}
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${(n / maxType) * 100}%` }}
                    />
                  </div>
                  <span className="tabular w-8 text-right font-medium">
                    {n}
                  </span>
                </div>
              ))
            )}
          </div>
        </Section>

        <Section
          title="Recent hardware changes"
          action={
            <Link
              to="/audit-logs"
              className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
            >
              All logs <ArrowRight className="size-3" />
            </Link>
          }
        >
          {data.recentComponentChanges.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No hardware changes recorded yet
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {data.recentComponentChanges.map((c) => {
                const host =
                  c.metadata?.hostname ??
                  (c.entityId ? hostnameById.get(c.entityId) : undefined) ??
                  "Device";
                return (
                  <li key={c.id} className="py-2.5">
                    <div className="flex items-baseline justify-between gap-2">
                      {c.entityId ? (
                        <Link
                          to={`/devices/${c.entityId}`}
                          className="text-sm font-medium hover:text-primary"
                        >
                          {host}
                        </Link>
                      ) : (
                        <span className="text-sm font-medium">{host}</span>
                      )}
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {timeAgo(c.createdAt)}
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {changeText(c)}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Section>
      </div>

      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Users className="size-3.5" /> {data.employees.active} active employees
      </div>
    </div>
  );
}
