"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { deleteClientAction } from "@/features/clients/actions";

export function DeleteClientButton({ clientId }: { clientId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function onDelete() {
    if (!confirm("Delete this client and all of their campaigns?")) return;
    setLoading(true);
    const result = await deleteClientAction(clientId);
    setLoading(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Client deleted");
    router.push("/clients");
    router.refresh();
  }

  return (
    <Button variant="destructive" onClick={onDelete} disabled={loading}>
      {loading ? "Deleting…" : "Delete"}
    </Button>
  );
}
