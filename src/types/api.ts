/** Tipe data dari backend inventory */

export type Role = "SUPERADMIN" | "ADMIN" | "SPV" | "IT_SUPPORT";
export type DeviceType =
  | "PC"
  | "LAPTOP"
  | "SERVER"
  | "NETWORK"
  | "NAS"
  | "PRINTER"
  | "OTHER";
export type MachineSource = "AGENT" | "EXPORT" | "MANUAL";
export type MachineStatus = "ONLINE" | "IDLE" | "OFFLINE";
export type DisplayStatus = MachineStatus | "STANDALONE";
export type ComponentType =
  | "CPU"
  | "MOTHERBOARD"
  | "RAM"
  | "STORAGE"
  | "GPU"
  | "PSU"
  | "CASING"
  | "MONITOR"
  | "BATTERY";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: Role;
}

export interface Ref {
  id: string;
  name: string;
}

export interface Metric {
  cpuPercent: number;
  ramPercent: number;
  gpuPercent: number | null;
  createdAt?: string;
}

export interface MachineListItem {
  id: string;
  hostname: string;
  assetTag: string | null;
  publicToken: string | null;
  type: DeviceType;
  source: MachineSource;
  brand: string | null;
  model: string | null;
  location: string | null;
  ipAddress: string | null;
  status: MachineStatus;
  lastSeenAt: string | null;
  exportedAt: string | null;
  loggedInUser: string | null;
  os: string | null;
  agentVersion: string | null;
  isShared: boolean;
  sharedLabel: string | null;
  employee: { id: string; name: string; email: string | null } | null;
  metric: Metric | null;
  specs: { cpu: string | null; ram: string | null; gpu: string | null };
}

export interface Component {
  id: string;
  machineId: string;
  type: ComponentType;
  manufacturer: string | null;
  model: string;
  serialNumber: string | null;
  capacity: string | null;
  slot: string | null;
  specs: Record<string, unknown> | null;
  source: "AGENT" | "MANUAL";
  firstSeenAt: string;
  removedAt: string | null;
  notes: string | null;
}

export interface MachineDetail extends Omit<
  MachineListItem,
  "employee" | "metric" | "specs"
> {
  serialNumber: string | null;
  notes: string | null;
  agentId: string | null;
  createdAt: string;
  updatedAt: string;
  interfaces: {
    id: string;
    macAddress: string;
    name: string | null;
    ipAddress: string | null;
  }[];
  components: Component[];
  assignments: {
    id: string;
    startedAt: string;
    endedAt: string | null;
    employee: { id: string; name: string; email: string | null };
    assignedBy: { id: string; name: string } | null;
  }[];
  networkDevices: {
    id: string;
    macAddress: string;
    ipAddress: string;
    hostname: string | null;
    lastSeenAt: string;
  }[];
}

export interface EmployeeListItem {
  id: string;
  name: string;
  email: string | null;
  isActive: boolean;
  joinDate: string | null;
  group: Ref | null;
  position: Ref | null;
  level: Ref | null;
  departments: Ref[];
  assignments: {
    id: string;
    startedAt: string;
    machine: {
      id: string;
      hostname: string;
      ipAddress: string | null;
      status: MachineStatus;
    };
  }[];
}
