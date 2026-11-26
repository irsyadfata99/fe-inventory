import { useState } from "react";
import { format } from "date-fns";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Loader2 } from "lucide-react";
import { Section } from "@/components/layout/Section";
import { cn } from "@/lib/utils";
import { useMachineMetrics } from "./api";

const RANGES = [
  { hours: 1, label: "1h" },
  { hours: 6, label: "6h" },
  { hours: 24, label: "24h" },
  { hours: 168, label: "7d" },
];

export function MetricsChart({ machineId }: { machineId: string }) {
  const [hours, setHours] = useState(6);
  const { data, isLoading } = useMachineMetrics(machineId, hours);

  // 7 hari = ribuan titik, cukup ambil tiap ke-n supaya grafik tetap ringan
  const step = Math.max(1, Math.floor((data?.length ?? 0) / 400));
  const points = (data ?? [])
    .filter((_, i) => i % step === 0)
    .map((m) => ({ ...m, t: new Date(m.createdAt).getTime() }));
  const hasGpu = points.some((p) => p.gpuPercent !== null);

  return (
    <Section
      title="Usage"
      action={
        <div className="flex gap-1">
          {RANGES.map((r) => (
            <button
              key={r.hours}
              onClick={() => setHours(r.hours)}
              className={cn(
                "rounded-md px-2 py-0.5 text-xs",
                hours === r.hours
                  ? "bg-primary/15 text-primary"
                  : "text-muted-foreground hover:bg-accent",
              )}
            >
              {r.label}
            </button>
          ))}
        </div>
      }
    >
      {isLoading ? (
        <div className="flex h-56 items-center justify-center">
          <Loader2 className="size-5 animate-spin text-primary" />
        </div>
      ) : points.length === 0 ? (
        <div className="flex h-56 items-center justify-center text-sm text-muted-foreground">
          No data in this range
        </div>
      ) : (
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={points}
              margin={{ top: 5, right: 8, left: -20, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis
                dataKey="t"
                type="number"
                scale="time"
                domain={["dataMin", "dataMax"]}
                tickFormatter={(t: number) =>
                  format(t, hours > 24 ? "dd/MM" : "HH:mm")
                }
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                stroke="var(--border)"
              />
              <YAxis
                domain={[0, 100]}
                unit="%"
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                stroke="var(--border)"
              />
              <Tooltip
                labelFormatter={(t) => format(Number(t), "dd MMM, HH:mm")}
                formatter={(v) => `${Math.round(Number(v))}%`}
                contentStyle={{
                  background: "var(--popover)",
                  border: "1px solid var(--border)",
                  borderRadius: 8,
                  fontSize: 12,
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line
                type="monotone"
                dataKey="cpuPercent"
                name="CPU"
                stroke="var(--chart-1)"
                dot={false}
                strokeWidth={1.5}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="ramPercent"
                name="RAM"
                stroke="var(--chart-2)"
                dot={false}
                strokeWidth={1.5}
                isAnimationActive={false}
              />
              {hasGpu && (
                <Line
                  type="monotone"
                  dataKey="gpuPercent"
                  name="GPU"
                  stroke="var(--chart-3)"
                  dot={false}
                  strokeWidth={1.5}
                  isAnimationActive={false}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </Section>
  );
}
