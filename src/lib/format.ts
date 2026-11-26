import { formatDistanceToNowStrict, format } from "date-fns";
import type { DeviceType, DisplayStatus, MachineListItem } from "@/types/api";

export function timeAgo(iso: string | null | undefined): string {
  if (!iso) return "—";
  return `${formatDistanceToNowStrict(new Date(iso))} ago`;
}

export function dateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  return format(new Date(iso), "dd MMM yyyy, HH:mm");
}

export function dateOnly(iso: string | null | undefined): string {
  if (!iso) return "—";
  return format(new Date(iso), "dd MMM yyyy");
}

/** Status yang ditampilkan: PC tanpa jaringan (EXPORT) selalu STANDALONE */
export function displayStatus(
  m: Pick<MachineListItem, "source" | "status">,
): DisplayStatus {
  return m.source === "EXPORT" ? "STANDALONE" : m.status;
}

export const TYPE_LABEL: Record<DeviceType, string> = {
  PC: "PC",
  LAPTOP: "Laptop",
  SERVER: "Server",
  NETWORK: "Network",
  NAS: "NAS",
  PRINTER: "Printer",
  OTHER: "Other",
};

/** Ringkas nama CPU: "Intel(R) Xeon(R) CPU E5-2680 v4 @ 2.40GHz" -> "Xeon E5-2680 v4" */
export function shortCpu(name: string | null): string | null {
  if (!name) return null;
  return name
    .replace(/\((R|TM)\)/gi, "")
    .replace(/\bCPU\b/gi, "")
    .replace(/@.*$/, "")
    .replace(/^(Intel|AMD)\s+/i, "")
    .replace(/\s+\d+-Core Processor/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** "NVIDIA GeForce RTX 3060 Ti" -> "RTX 3060 Ti" */
export function shortGpu(name: string | null): string | null {
  if (!name) return null;
  return name
    .replace(/^NVIDIA\s+/i, "")
    .replace(/^GeForce\s+/i, "")
    .replace(/^AMD\s+Radeon\s+/i, "Radeon ")
    .trim();
}
