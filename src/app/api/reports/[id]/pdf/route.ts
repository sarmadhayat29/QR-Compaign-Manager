import { NextResponse } from "next/server";
import { getReportPdfData } from "@/features/reports/actions";
import { buildReportPdf } from "@/features/reports/pdf";
import { isSupabaseConfigured } from "@/lib/env";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Not configured" }, { status: 503 });
  }

  const { id } = await context.params;
  const result = await getReportPdfData(id);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 404 });
  }

  const bytes = await buildReportPdf(result.data);
  const filename = `${result.data.title.replace(/[^\w\-]+/g, "_").slice(0, 60)}.pdf`;

  return new NextResponse(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
