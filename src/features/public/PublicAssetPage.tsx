import { Link, useParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Cpu,
  HardDrive,
  Layers,
  Loader2,
  MapPin,
  MemoryStick,
  ShieldAlert,
  User,
  Users,
} from "lucide-react";
import type { ReactNode } from "react";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { api, ApiError } from "@/lib/api";
import { dateOnly, timeAgo, TYPE_LABEL } from "@/lib/format";
import { StatusBadge } from "@/features/machines/StatusBadge";
import { useMe } from "@/features/auth/api";
import type { DeviceType, DisplayStatus } from "@/types/api";

interface PublicAsset {
  id: string;
  assetTag: string | null;
  name: string;
  type: DeviceType;
  brand: string | null;
  model: string | null;
  location: string | null;
  os: string | null;
  status: DisplayStatus;
  lastSeenAt: string | null;
  specs: {
    cpu: string | null;
    ram: string | null;
    gpu: string | null;
    storage: string | null;
  };
  shared: string | boolean;
  user: {
    name: string;
    position: string | null;
    departments: string[];
    since: string;
  } | null;
}

function Row({
  icon,
  label,
  children,
}: {
  icon: ReactNode;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start gap-3 py-2.5">
      <span className="mt-0.5 text-primary">{icon}</span>
      <div className="min-w-0">
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="text-sm">{children}</div>
      </div>
    </div>
  );
}

/** Halaman hasil scan QR stiker. Bisa dibuka tanpa login. */
export function PublicAssetPage() {
  const { token = "" } = useParams();
  const { data: me } = useMe();
  const {
    data: a,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["public-asset", token],
    queryFn: async () =>
      (await api<{ asset: PublicAsset }>(`/public/assets/${token}`)).asset,
    retry: false,
  });

  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col p-4">
      <header className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img src="/logo.png" alt="" className="size-8" />
          <div className="leading-tight">
            <div className="text-sm font-semibold">Motionegg Studios</div>
            <div className="text-[11px] text-muted-foreground">
              Asset information
            </div>
          </div>
        </div>
        <ThemeToggle />
      </header>

      {isLoading ? (
        <div className="flex flex-1 items-center justify-center">
          <Loader2 className="size-6 animate-spin text-primary" />
        </div>
      ) : error || !a ? (
        <div className="glass flex flex-col items-center gap-3 rounded-2xl p-8 text-center">
          <ShieldAlert className="size-10 text-destructive" />
          <div className="font-semibold">Asset not found</div>
          <p className="text-sm text-muted-foreground">
            {error instanceof ApiError && error.status === 429
              ? "Too many requests, please try again in a minute."
              : "This sticker may be outdated. Please contact IT Support."}
          </p>
        </div>
      ) : (
        <div className="glass overflow-hidden rounded-2xl">
          <div className="border-b border-border bg-primary/10 px-5 py-5 text-center">
            <div className="font-mono text-2xl font-bold tracking-wider text-primary">
              {a.assetTag ?? "—"}
            </div>
            <div className="mt-1 text-lg font-semibold">{a.name}</div>
            <div className="mt-1 flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <span>{TYPE_LABEL[a.type]}</span>
              <span>·</span>
              <StatusBadge status={a.status} />
            </div>
            {a.lastSeenAt && a.status !== "ONLINE" && (
              <div className="mt-1 text-xs text-muted-foreground">
                Last seen {timeAgo(a.lastSeenAt)}
              </div>
            )}
          </div>

          <div className="divide-y divide-border px-5">
            {a.shared ? (
              <Row icon={<Users className="size-4" />} label="Used by">
                Shared device{typeof a.shared === "string" && ` · ${a.shared}`}
              </Row>
            ) : (
              <Row icon={<User className="size-4" />} label="Used by">
                {a.user ? (
                  <>
                    <div className="font-medium">{a.user.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {[a.user.position, a.user.departments.join(", ")]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Since {dateOnly(a.user.since)}
                    </div>
                  </>
                ) : (
                  <span className="text-muted-foreground">Not assigned</span>
                )}
              </Row>
            )}

            {a.location && (
              <Row icon={<MapPin className="size-4" />} label="Location">
                {a.location}
              </Row>
            )}
            {a.specs.cpu && (
              <Row icon={<Cpu className="size-4" />} label="Processor">
                {a.specs.cpu}
              </Row>
            )}
            {a.specs.ram && (
              <Row icon={<MemoryStick className="size-4" />} label="Memory">
                {a.specs.ram}
              </Row>
            )}
            {a.specs.gpu && (
              <Row icon={<Layers className="size-4" />} label="Graphics">
                {a.specs.gpu}
              </Row>
            )}
            {a.specs.storage && (
              <Row icon={<HardDrive className="size-4" />} label="Storage">
                {a.specs.storage}
              </Row>
            )}
            {(a.brand || a.model || a.os) && (
              <Row
                icon={<Layers className="size-4 opacity-0" />}
                label="Model / OS"
              >
                {[[a.brand, a.model].filter(Boolean).join(" "), a.os]
                  .filter(Boolean)
                  .join(" · ")}
              </Row>
            )}
          </div>

          {me && (
            <div className="border-t border-border p-4">
              <Link
                to={`/devices/${a.id}`}
                className="flex h-9 w-full items-center justify-center rounded-md bg-primary text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
              >
                Open full details
              </Link>
            </div>
          )}
        </div>
      )}

      <p className="mt-auto pt-6 text-center text-xs text-muted-foreground">
        Found a problem with this device? Contact IT Support.
      </p>
    </div>
  );
}
