import { createBrowserRouter } from "react-router";
import { AppLayout } from "@/components/layout/AppLayout";
import { ComingSoon } from "@/components/layout/ComingSoon";
import { LoginPage } from "@/features/auth/LoginPage";
import { RequireAuth } from "@/features/auth/RequireAuth";
import { can } from "@/lib/roles";
import { DevicesPage } from "@/features/machines/DevicesPage";
import { DeviceDetailPage } from "@/features/machines/DeviceDetailPage";
import { PublicAssetPage } from "@/features/public/PublicAssetPage";
import { DashboardPage } from "@/features/dashboard/DashboardPage";
import { NetworkPage } from "@/features/network/NetworkPage";
import { EmployeesPage } from "@/features/employees/EmployeesPage";
import { MasterPage } from "@/features/master/MasterPage";
import { UsersPage } from "@/features/users/UsersPage";
import { AuditLogsPage } from "@/features/audit-logs/AuditLogsPage";

export const router = createBrowserRouter([
  { path: "/login", element: <LoginPage /> },
  // Halaman publik scan QR stiker (tanpa login)
  { path: "/a/:token", element: <PublicAssetPage /> },
  {
    element: (
      <RequireAuth>
        <AppLayout />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <DashboardPage /> },
      { path: "devices", element: <DevicesPage /> },
      { path: "devices/:id", element: <DeviceDetailPage /> },
      { path: "network", element: <NetworkPage /> },
      { path: "employees", element: <EmployeesPage /> },
      { path: "master", element: <MasterPage /> },
      {
        path: "users",
        element: (
          <RequireAuth allow={can.manageUsers}>
            <UsersPage />
          </RequireAuth>
        ),
      },
      {
        path: "audit-logs",
        element: (
          <RequireAuth allow={can.viewAuditLogs}>
            <AuditLogsPage />
          </RequireAuth>
        ),
      },
    ],
  },
  { path: "*", element: <ComingSoon title="Page not found" /> },
]);
