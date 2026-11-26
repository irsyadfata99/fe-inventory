import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router";
import { Loader2 } from "lucide-react";
import type { Role } from "@/types/api";
import { useMe } from "./api";

/** Lindungi halaman: harus login, dan (opsional) punya role tertentu */
export function RequireAuth({
  children,
  allow,
}: {
  children: ReactNode;
  allow?: (role: Role) => boolean;
}) {
  const { data: user, isLoading } = useMe();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="size-6 animate-spin text-primary" />
      </div>
    );
  }
  if (!user)
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (allow && !allow(user.role)) return <Navigate to="/" replace />;
  return <>{children}</>;
}
