"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

function ChartSkeleton({ height = "h-56" }: { height?: string }) {
  return <Skeleton className={`${height} w-full rounded-xl`} />;
}

export const ScansTrendChart = dynamic(
  () => import("./charts").then((m) => m.ScansTrendChart),
  { ssr: false, loading: () => <ChartSkeleton /> },
);

export const BreakdownBarChart = dynamic(
  () => import("./charts").then((m) => m.BreakdownBarChart),
  { ssr: false, loading: () => <ChartSkeleton height="h-52" /> },
);

export const BreakdownPieChart = dynamic(
  () => import("./charts").then((m) => m.BreakdownPieChart),
  { ssr: false, loading: () => <ChartSkeleton height="h-52" /> },
);

export const ScanDistributionChart = dynamic(
  () => import("./charts").then((m) => m.ScanDistributionChart),
  { ssr: false, loading: () => <ChartSkeleton height="h-52" /> },
);
