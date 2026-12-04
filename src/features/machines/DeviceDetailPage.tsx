import { useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, Loader2, Pencil, Power } from "lucide-react";
import { toast } from "sonner";
import { AvicaAccess } from "./AvicaAccess";
import { Button } from "@/components/ui/button";
import { EditDeviceForm } from "./EditDeviceForm";
import { Field, Section } from "@/components/layout/Section";
import { can } from "@/lib/roles";
import { dateTime, displayStatus, timeAgo, TYPE_LABEL } from "@/lib/format";
import { useMe } from "@/features/auth/api";
import { useMachine, useWakeMachine } from "./api";
import { StatusBadge } from "./StatusBadge";
import { MetricsChart } from "./MetricsChart";
import { ComponentsCard } from "./ComponentsCard";
import { AssignmentCard } from "./AssignmentCard";
import { QrCard } from "./QrCard";

const SOURCE_LABEL = { AGENT: "Agent", EXPORT: "Export file (offline PC)", MANUAL: "Manual entry" } as const;

export function DeviceDetailPage() {
  const { id = "" } = useParams();
  const { data: me } = useMe();
  const { data: m, isLoading, error } = useMachine(id);
  const canWrite = !!me && can.writeInventory(me.role);
  const canDelete = !!me && can.deleteMachine(me.role);
  const [editOpen, setEditOpen] = useState(false);
  const wake = useWakeMachine(id);

  if (isLoading) {
    return (
      <div className="flex h-60 items-center justify-center">
        <Loader2 className="size-6 animate-spin text-primary" />
      </div>
    );
  }
  if (error || !m) return <div className="glass rounded-xl p-6 text-sm text-destructive">{error?.message ?? "Not found"}</div>;

  const status = displayStatus(m);
  const lastSeen = m.source === "EXPORT" ? m.exportedAt : m.lastSeenAt;

  return (
    <div className="space-y-4">
      <Link to="/devices" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Devices
      </Link>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">{m.hostname}</h1>
            <StatusBadge status={status} />
          </div>
          <p className="text-sm text-muted-foreground">
            {m.assetTag ?? "No asset tag"} · {TYPE_LABEL[m.type]}
            {m.location && ` · ${m.location}`}
          </p>
        </div>
        {canWrite && (
          <div className="flex gap-2">
            {m.status === "OFFLINE" && m.source !== "EXPORT" && (
              <Button
                variant="outline"
                disabled={wake.isPending}
                onClick={() =>
                  wake.mutate(undefined, {
                    onSuccess: () => toast.success(`Wake signal sent to ${m.hostname}. It may take 1–2 minutes to come online.`),
                    onError: (e) => toast.error(e.message),
                  })
                }
              >
                {wake.isPending ? <Loader2 className="size-4 animate-spin" /> : <Power className="size-4" />}
                Wake
              </Button>
            )}
            <Button variant="outline" onClick={() => setEditOpen(true)}>
              <Pencil className="size-4" /> Edit
            </Button>
          </div>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div className="space-y-4">
          <Section title="Overview">
            <dl>
              <Field label="IP address">
                <span className="tabular font-mono text-xs">{m.ipAddress ?? "—"}</span>
              </Field>
              <Field label="MAC">
                {m.interfaces.length ? (
                  <div className="space-y-0.5">
                    {m.interfaces.map((i) => (
                      <div key={i.id} className="font-mono text-xs">
                        {i.macAddress}
                        {i.name && <span className="ml-2 font-sans text-muted-foreground">{i.name}</span>}
                      </div>
                    ))}
                  </div>
                ) : (
                  "—"
                )}
              </Field>
              <Field label="Avica">
                <AvicaAccess machineId={m.id} avicaId={m.avicaId} hasPassword={m.hasAvicaPassword} />
              </Field>
              <Field label="OS">{m.os}</Field>
              <Field label="Logged in">{m.loggedInUser}</Field>
              <Field label="Brand / model">{[m.brand, m.model].filter(Boolean).join(" ") || null}</Field>
              <Field label="Serial">{m.serialNumber}</Field>
              <Field label="Source">
                {SOURCE_LABEL[m.source]}
                {m.agentVersion && <span className="text-muted-foreground"> · v{m.agentVersion}</span>}
              </Field>
              <Field label={m.source === "EXPORT" ? "Exported" : "Last seen"}>
                {lastSeen ? (
                  <span title={dateTime(lastSeen)}>{timeAgo(lastSeen)}</span>
                ) : (
                  "—"
                )}
              </Field>
              <Field label="Registered">{dateTime(m.createdAt)}</Field>
              {m.notes && <Field label="Notes">{m.notes}</Field>}
            </dl>
          </Section>

          <AssignmentCard machine={m} canWrite={canWrite} />
          <QrCard machine={m} canWrite={canWrite} />
        </div>

        <div className="space-y-4">
          {m.source === "AGENT" && <MetricsChart machineId={m.id} />}
          <ComponentsCard machineId={m.id} active={m.components} canWrite={canWrite} />
        </div>
      </div>

      {canWrite && <EditDeviceForm open={editOpen} machine={m} canDelete={canDelete} onClose={() => setEditOpen(false)} />}
    </div>
  );
}
