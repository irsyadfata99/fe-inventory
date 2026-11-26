import { useState } from "react";
import { toast } from "sonner";
import { Check, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Section } from "@/components/layout/Section";
import { can } from "@/lib/roles";
import { useMe } from "@/features/auth/api";
import {
  MASTER_LABEL,
  useMaster,
  useMasterMutations,
  type MasterType,
} from "./api";

function MasterList({
  type,
  canWrite,
}: {
  type: MasterType;
  canWrite: boolean;
}) {
  const { data, isLoading } = useMaster(type);
  const { create, rename, remove } = useMasterMutations(type);
  const [newName, setNewName] = useState("");
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(
    null,
  );

  const add = async () => {
    const name = newName.trim();
    if (!name) return;
    try {
      await create.mutateAsync(name);
      setNewName("");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const save = async () => {
    if (!editing?.name.trim()) return;
    try {
      await rename.mutateAsync({ id: editing.id, name: editing.name.trim() });
      setEditing(null);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const del = async (id: string, name: string) => {
    if (!window.confirm(`Delete "${name}"?`)) return;
    try {
      await remove.mutateAsync(id);
      toast.success(`"${name}" deleted`);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <Section
      title={MASTER_LABEL[type]}
      action={
        <span className="text-xs text-muted-foreground">
          {data?.length ?? 0}
        </span>
      }
    >
      {canWrite && (
        <form
          className="mb-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void add();
          }}
        >
          <Input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder={`New ${MASTER_LABEL[type].toLowerCase()}`}
          />
          <Button
            type="submit"
            size="icon"
            disabled={!newName.trim() || create.isPending}
            aria-label="Add"
          >
            {create.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Plus className="size-4" />
            )}
          </Button>
        </form>
      )}

      {isLoading ? (
        <Loader2 className="mx-auto size-5 animate-spin text-primary" />
      ) : !data?.length ? (
        <p className="text-sm text-muted-foreground">No items yet</p>
      ) : (
        <ul className="divide-y divide-border">
          {data.map((item) => (
            <li key={item.id} className="group flex items-center gap-2 py-1.5">
              {editing?.id === item.id ? (
                <form
                  className="flex flex-1 gap-1"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void save();
                  }}
                >
                  <Input
                    autoFocus
                    value={editing.name}
                    onChange={(e) =>
                      setEditing({ ...editing, name: e.target.value })
                    }
                    className="h-8"
                  />
                  <Button
                    type="submit"
                    size="icon"
                    variant="ghost"
                    className="size-8"
                    aria-label="Save"
                  >
                    <Check className="size-4" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="size-8"
                    onClick={() => setEditing(null)}
                    aria-label="Cancel"
                  >
                    <X className="size-4" />
                  </Button>
                </form>
              ) : (
                <>
                  <span className="flex-1 text-sm">{item.name}</span>
                  <span
                    className="tabular text-xs text-muted-foreground"
                    title="Employees using this"
                  >
                    {item._count?.employees ?? 0}
                  </span>
                  {canWrite && (
                    <div className="flex opacity-0 transition-opacity group-hover:opacity-100">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="size-7"
                        onClick={() =>
                          setEditing({ id: item.id, name: item.name })
                        }
                        aria-label="Rename"
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="size-7 text-destructive"
                        onClick={() => void del(item.id, item.name)}
                        disabled={(item._count?.employees ?? 0) > 0}
                        aria-label="Delete"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

export function MasterPage() {
  const { data: me } = useMe();
  const canWrite = !!me && can.writeMaster(me.role);
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Master Data</h1>
        <p className="text-sm text-muted-foreground">
          Lists used in the employee form. The number shows how many employees
          use each item.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {(["groups", "positions", "levels", "departments"] as MasterType[]).map(
          (t) => (
            <MasterList key={t} type={t} canWrite={canWrite} />
          ),
        )}
      </div>
    </div>
  );
}
