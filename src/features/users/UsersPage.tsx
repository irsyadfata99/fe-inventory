import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { api } from "@/lib/api";
import { ROLE_LABEL } from "@/lib/roles";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useMe } from "@/features/auth/api";
import type { Role } from "@/types/api";

interface AppUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  createdBy: { id: string; name: string } | null;
}

const ALL_ROLES: Role[] = ["SUPERADMIN", "ADMIN", "SPV", "IT_SUPPORT"];
const selectCls =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** Sama dengan aturan backend: Admin hanya mengelola SPV & IT Support */
const manageable = (actor: Role): Role[] =>
  actor === "SUPERADMIN" ? ALL_ROLES : ["SPV", "IT_SUPPORT"];

function UserForm({
  open,
  user,
  onClose,
}: {
  open: boolean;
  user: AppUser | null;
  onClose: () => void;
}) {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const roles = me ? manageable(me.role) : [];
  const [form, setForm] = useState({
    email: "",
    name: "",
    role: "IT_SUPPORT" as Role,
    isActive: true,
  });
  const isSelf = user?.id === me?.id;

  useEffect(() => {
    if (open)
      setForm(
        user
          ? {
              email: user.email,
              name: user.name,
              role: user.role,
              isActive: user.isActive,
            }
          : { email: "", name: "", role: "IT_SUPPORT", isActive: true },
      );
  }, [open, user]);

  const done = () => void qc.invalidateQueries({ queryKey: ["users"] });
  const save = useMutation({
    mutationFn: () =>
      user
        ? api(`/users/${user.id}`, {
            method: "PATCH",
            body: isSelf
              ? { name: form.name }
              : { name: form.name, role: form.role, isActive: form.isActive },
          })
        : api("/users", {
            method: "POST",
            body: { email: form.email, name: form.name, role: form.role },
          }),
    onSuccess: () => {
      toast.success(user ? "User updated" : "User added");
      done();
      onClose();
    },
    onError: (e) => toast.error(e.message),
  });
  const remove = useMutation({
    mutationFn: () => api(`/users/${user!.id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("User deleted");
      done();
      onClose();
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 p-0 sm:max-w-md"
      >
        <div className="border-b border-border px-5 py-4">
          <SheetTitle>{user ? "Edit user" : "Add user"}</SheetTitle>
          <p className="mt-1 text-xs text-muted-foreground">
            Users sign in with their @motioneggstudios.com mailbox password. No
            separate password is stored.
          </p>
        </div>
        <form
          className="flex-1 space-y-4 overflow-y-auto px-5 py-4"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate();
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="u-email">Email</Label>
            <Input
              id="u-email"
              type="email"
              value={form.email}
              disabled={!!user}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="name@motioneggstudios.com"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="u-name">Name</Label>
            <Input
              id="u-name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Role</Label>
            <select
              value={form.role}
              disabled={isSelf}
              onChange={(e) =>
                setForm({ ...form, role: e.target.value as Role })
              }
              className={selectCls}
            >
              {(user && !roles.includes(user.role)
                ? [user.role, ...roles]
                : roles
              ).map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABEL[r]}
                </option>
              ))}
            </select>
          </div>
          {user && !isSelf && (
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) =>
                  setForm({ ...form, isActive: e.target.checked })
                }
              />
              Active (can sign in)
            </label>
          )}
          {isSelf && (
            <p className="text-xs text-muted-foreground">
              You can't change your own role or status.
            </p>
          )}
          <button type="submit" hidden />
        </form>
        <div className="flex items-center gap-2 border-t border-border px-5 py-3">
          {user && !isSelf && (
            <Button
              variant="ghost"
              className="text-destructive"
              disabled={remove.isPending}
              onClick={() =>
                window.confirm(`Delete ${user.email}?`) && remove.mutate()
              }
            >
              Delete
            </Button>
          )}
          <div className="flex-1" />
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={() => save.mutate()}
            disabled={
              save.isPending ||
              !form.name.trim() ||
              (!user && !form.email.trim())
            }
          >
            {save.isPending && <Loader2 className="size-4 animate-spin" />}
            Save
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function UsersPage() {
  const { data: me } = useMe();
  const { data, isLoading } = useQuery({
    queryKey: ["users"],
    queryFn: async () => (await api<{ users: AppUser[] }>("/users")).users,
  });
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<AppUser | null>(null);
  const [open, setOpen] = useState(false);
  const roles = me ? manageable(me.role) : [];

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data ?? []).filter(
      (u) => !q || u.email.includes(q) || u.name.toLowerCase().includes(q),
    );
  }, [data, search]);

  const openForm = (u: AppUser | null) => {
    setEditing(u);
    setOpen(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Users</h1>
          <p className="text-sm text-muted-foreground">
            Who can sign in to Inventory
          </p>
        </div>
        <Button onClick={() => openForm(null)}>
          <Plus className="size-4" /> Add user
        </Button>
      </div>

      <div className="relative w-full sm:w-72">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name or email..."
          className="pl-9"
        />
      </div>

      <div className="glass overflow-hidden rounded-xl">
        {isLoading ? (
          <div className="flex h-40 items-center justify-center">
            <Loader2 className="size-5 animate-spin text-primary" />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="text-xs">User</TableHead>
                <TableHead className="text-xs">Role</TableHead>
                <TableHead className="text-xs">Status</TableHead>
                <TableHead className="text-xs">Last sign in</TableHead>
                <TableHead className="text-xs">Added by</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((u) => {
                const editable = u.id === me?.id || roles.includes(u.role);
                return (
                  <TableRow
                    key={u.id}
                    onClick={editable ? () => openForm(u) : undefined}
                    className={cn(
                      editable && "cursor-pointer",
                      !u.isActive && "opacity-50",
                    )}
                  >
                    <TableCell>
                      <div className="font-medium">
                        {u.name}
                        {u.id === me?.id && (
                          <span className="ml-2 text-[11px] text-primary">
                            you
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {u.email}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">
                      {ROLE_LABEL[u.role]}
                    </TableCell>
                    <TableCell className="text-sm">
                      {u.isActive ? "Active" : "Disabled"}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {u.lastLoginAt ? timeAgo(u.lastLoginAt) : "Never"}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {u.createdBy?.name ?? "—"}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>

      <UserForm open={open} user={editing} onClose={() => setOpen(false)} />
    </div>
  );
}
