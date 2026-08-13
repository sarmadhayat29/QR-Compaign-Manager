"use client";

import Link from "next/link";
import { FolderOpen, QrCode, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function LibraryEmptyState({
  title,
  description,
  icon = "qr",
  className,
}: {
  title: string;
  description: string;
  icon?: "qr" | "search" | "folder";
  className?: string;
}) {
  const Icon = icon === "search" ? Search : icon === "folder" ? FolderOpen : QrCode;
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border border-dashed border-border bg-gradient-to-b from-muted/40 to-transparent px-6 py-16 text-center",
        className,
      )}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 50% 0%, color-mix(in srgb, var(--brand) 18%, transparent), transparent 55%)",
        }}
        aria-hidden
      />
      <div className="relative mx-auto flex size-14 items-center justify-center rounded-2xl border border-border bg-background text-brand shadow-sm">
        <Icon className="size-6" aria-hidden />
      </div>
      <h3 className="relative mt-5 font-heading text-lg font-semibold tracking-tight">
        {title}
      </h3>
      <p className="relative mx-auto mt-2 max-w-md text-sm text-muted-foreground text-pretty">
        {description}
      </p>
      <div className="relative mt-6 flex flex-wrap items-center justify-center gap-2">
        <Button nativeButton={false} render={<Link href="/template/custom" />}>Create a QR</Button>
        <Button variant="outline" nativeButton={false} render={<Link href="/#assistant" />}>
          Ask the assistant
        </Button>
      </div>
    </div>
  );
}
