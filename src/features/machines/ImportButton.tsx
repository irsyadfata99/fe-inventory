import { useRef } from "react";
import { useNavigate } from "react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { machineKeys } from "./api";

/** Upload file hasil `inventory-agent.exe export` dari PC tanpa jaringan */
export function ImportButton() {
  const input = useRef<HTMLInputElement>(null);
  const qc = useQueryClient();
  const navigate = useNavigate();

  const upload = useMutation({
    mutationFn: async (file: File) => {
      let body: unknown;
      try {
        body = JSON.parse(await file.text());
      } catch {
        throw new Error("File is not valid JSON");
      }
      return api<{ machineId: string; added: number; removed: number }>(
        "/machines/import",
        { method: "POST", body },
      );
    },
    onSuccess: (r) => {
      toast.success(
        `Imported · ${r.added} added, ${r.removed} removed components`,
      );
      void qc.invalidateQueries({ queryKey: machineKeys.all });
      navigate(`/devices/${r.machineId}`);
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <>
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) upload.mutate(file);
          e.target.value = "";
        }}
      />
      <Button
        variant="outline"
        onClick={() => input.current?.click()}
        disabled={upload.isPending}
        title="Upload a file from an offline PC"
      >
        {upload.isPending ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <Upload className="size-4" />
        )}
        Import
      </Button>
    </>
  );
}
