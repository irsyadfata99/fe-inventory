import type { Role } from "@/types/api";

/** Hak akses per fitur, harus sama dengan aturan di backend */
export const can = {
  manageUsers: (r: Role) => r === "SUPERADMIN" || r === "ADMIN",
  viewAuditLogs: (r: Role) => r === "SUPERADMIN" || r === "ADMIN",
  writeMaster: (r: Role) => r === "SUPERADMIN" || r === "ADMIN" || r === "SPV",
  writeInventory: (r: Role) =>
    r === "SUPERADMIN" || r === "ADMIN" || r === "IT_SUPPORT",
  deleteMachine: (r: Role) => r === "SUPERADMIN" || r === "ADMIN",
};

export const ROLE_LABEL: Record<Role, string> = {
  SUPERADMIN: "Superadmin",
  ADMIN: "Admin",
  SPV: "Supervisor",
  IT_SUPPORT: "IT Support",
};
