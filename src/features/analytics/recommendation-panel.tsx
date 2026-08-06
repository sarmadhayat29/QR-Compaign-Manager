import Link from "next/link";
import { Lightbulb, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { SmartRecommendationResult } from "./recommendations";
import { cn } from "@/lib/utils";

const CATEGORY_LABEL: Record<string, string> = {
  peak_hours: "Peak hours",
  locations: "Locations",
  campaign_improvement: "Improvement",
  low_performance: "Low performance",
  seasonal: "Seasonal",
  devices: "Devices",
  referrers: "Referrers",
  health: "Health",
};

function severityClass(severity: string) {
  if (severity === "critical") return "border-destructive/40 bg-destructive/5";
  if (severity === "warning") return "border-amber-500/30 bg-amber-500/5";
  return "border-border bg-background/70";
}

export function SmartRecommendationsPanel({
  result,
  title = "Smart recommendations",
}: {
  result: SmartRecommendationResult;
  title?: string;
}) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="size-4 text-brand" aria-hidden />
              {title}
            </CardTitle>
            <CardDescription className="mt-1.5 text-pretty">
              {result.summary}
            </CardDescription>
          </div>
          <Badge variant="outline" className="shrink-0 font-normal">
            {result.provider === "rules" ? "Rules engine" : result.provider}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {result.recommendations.map((rec) => (
          <article
            key={rec.id}
            className={cn(
              "rounded-xl border px-4 py-3",
              severityClass(rec.severity),
            )}
          >
            <div className="flex flex-wrap items-center gap-2">
              <Lightbulb className="size-3.5 shrink-0 text-brand" aria-hidden />
              <h3 className="font-heading text-sm font-semibold tracking-tight">
                {rec.title}
              </h3>
              <Badge variant="secondary" className="text-[10px] font-normal">
                {CATEGORY_LABEL[rec.category] ?? rec.category}
              </Badge>
              {rec.metric ? (
                <span className="text-[11px] text-muted-foreground">
                  {rec.metric}
                </span>
              ) : null}
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground text-pretty">
              {rec.detail}
            </p>
            {rec.campaign_id && rec.action_label ? (
              <Button
                size="sm"
                variant="outline"
                className="mt-3"
                nativeButton={false} render={<Link href={`/campaigns/${rec.campaign_id}`} />}
              >
                {rec.action_label}
              </Button>
            ) : null}
          </article>
        ))}
        <p className="text-[11px] text-muted-foreground">
          Designed for a future AI upgrade — same recommendation shape, swap the
          provider without changing this UI.
        </p>
      </CardContent>
    </Card>
  );
}
