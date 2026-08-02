"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { deleteReportAction } from "@/features/reports/actions";

export function DeleteReportButton({ reportId }: { reportId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function onDelete() {
    if (!confirm("Delete this report?")) return;
    setLoading(true);
    const result = await deleteReportAction(reportId);
    setLoading(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Report deleted");
    router.push("/reports");
    router.refresh();
  }

  return (
    <Button variant="destructive" onClick={onDelete} disabled={loading}>
      {loading ? "Deleting…" : "Delete"}
    </Button>
  );
}
