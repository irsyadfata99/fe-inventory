import { useState } from "react";
import { NavLink, Outlet } from "react-router";
import {
  Boxes,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Monitor,
  Network,
  ShieldCheck,
  Users,
  UserSquare2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { can, ROLE_LABEL } from "@/lib/roles";
import type { Role } from "@/types/api";
import { useLogout, useMe } from "@/features/auth/api";
import { ThemeToggle } from "./ThemeToggle";
import { useLiveUpdates } from "@/hooks/useLiveUpdates";

interface NavItem {
  to: string;
  label: string;
  icon: typeof Monitor;
  allow?: (r: Role) => boolean;
}

const NAV: NavItem[] = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/devices", label: "Devices", icon: Monitor },
  { to: "/network", label: "Network", icon: Network },
  { to: "/employees", label: "Employees", icon: UserSquare2 },
  { to: "/master", label: "Master Data", icon: Boxes },
  { to: "/users", label: "Users", icon: Users, allow: can.manageUsers },
  {
    to: "/audit-logs",
    label: "Audit Logs",
    icon: ClipboardList,
    allow: can.viewAuditLogs,
  },
];

function SidebarNav({
  role,
  onNavigate,
}: {
  role: Role;
  onNavigate?: () => void;
}) {
  return (
    <nav className="flex flex-col gap-1 p-3">
      {NAV.filter((n) => !n.allow || n.allow(role)).map((n) => (
        <NavLink
          key={n.to}
          to={n.to}
          end={n.to === "/"}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              isActive
                ? "bg-sidebar-primary/15 text-sidebar-primary"
                : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
            )
          }
        >
          <n.icon className="size-4" />
          {n.label}
        </NavLink>
      ))}
    </nav>
  );
}

function Brand() {
  return (
    <div className="flex h-14 items-center gap-2.5 px-5">
      <img src="/logo.png" alt="" className="size-7" />
      <div className="leading-tight">
        <div className="text-sm font-semibold">Motionegg</div>
        <div className="text-[11px] text-muted-foreground">Inventory</div>
      </div>
    </div>
  );
}

export function AppLayout() {
  const { data: user } = useMe();
  const logout = useLogout();
  const [mobileOpen, setMobileOpen] = useState(false);
  useLiveUpdates(!!user); // realtime (SSE) selama login
  if (!user) return null;

  return (
    <div className="flex h-full">
      {/* Sidebar desktop */}
      <aside className="glass hidden w-60 shrink-0 flex-col border-y-0 border-l-0 bg-sidebar md:flex">
        <Brand />
        <SidebarNav role={user.role} />
        <div className="mt-auto flex items-center gap-2 p-4 text-xs text-muted-foreground">
          <ShieldCheck className="size-3.5" /> {ROLE_LABEL[user.role]}
        </div>
      </aside>

      {/* Sidebar mobile */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-64 p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <Brand />
          <SidebarNav
            role={user.role}
            onNavigate={() => setMobileOpen(false)}
          />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="glass flex h-14 shrink-0 items-center gap-2 border-x-0 border-t-0 px-4">
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setMobileOpen(true)}
          >
            <Menu className="size-5" />
          </Button>
          <div className="flex-1" />
          <ThemeToggle />
          <DropdownMenu>
            {/* Trigger sudah berupa <button>, jadi cukup diberi class (tanpa asChild) */}
            <DropdownMenuTrigger className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
              <span className="flex size-7 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
                {user.name.slice(0, 2).toUpperCase()}
              </span>
              <span className="hidden sm:inline">{user.name}</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <div className="px-2 py-1.5 text-sm">
                <div className="font-medium">{user.name}</div>
                <div className="text-xs text-muted-foreground">
                  {user.email}
                </div>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => logout.mutate()}>
                <LogOut className="size-4" /> Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>

        <main className="min-h-0 flex-1 overflow-auto p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
