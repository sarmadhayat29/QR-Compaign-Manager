"use client";

import { useEffect, useState } from "react";
import { Download, Copy, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { campaignRedirectUrl, generateQrDataUrl, generateQrSvg } from "@/lib/qr";
import type { Campaign } from "@/types";

interface QrPreviewCardProps {
  campaign: Campaign;
}

export function QrPreviewCard({ campaign }: QrPreviewCardProps) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const content =
    campaign.type === "dynamic"
      ? campaignRedirectUrl(campaign.short_code)
      : (campaign.static_content ?? "");

  useEffect(() => {
    let cancelled = false;
    async function run() {
      try {
        if (!content) {
          setError("Nothing to encode yet.");
          return;
        }
        const url = await generateQrDataUrl(content, {
          fgColor: campaign.fg_color,
          bgColor: campaign.bg_color,
        });
        if (!cancelled) {
          setDataUrl(url);
          setError(null);
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Failed to generate QR");
        }
      }
    }
    void run();
    return () => {
      cancelled = true;
    };
  }, [content, campaign.fg_color, campaign.bg_color]);

  async function downloadPng() {
    if (!dataUrl) return;
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `${campaign.short_code}.png`;
    a.click();
  }

  async function downloadSvg() {
    try {
      const svg = await generateQrSvg(content, {
        fgColor: campaign.fg_color,
        bgColor: campaign.bg_color,
      });
      const blob = new Blob([svg], { type: "image/svg+xml" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${campaign.short_code}.svg`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "SVG download failed");
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      toast.success("Copied");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Could not copy");
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">QR code</CardTitle>
        <CardDescription>
          {campaign.type === "dynamic"
            ? "Print this code. Destination can change anytime without reprinting."
            : "Static code — content is baked in and cannot be edited after print."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex justify-center rounded-lg border border-border bg-white p-4">
          {dataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={dataUrl}
              alt={`QR for ${campaign.name}`}
              className="size-48"
            />
          ) : (
            <div className="flex size-48 items-center justify-center text-sm text-muted-foreground">
              {error ?? "Generating…"}
            </div>
          )}
        </div>

        <div className="rounded-lg bg-muted/50 px-3 py-2 font-mono text-xs break-all">
          {content || "—"}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={downloadPng} disabled={!dataUrl}>
            <Download className="size-4" />
            PNG
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={downloadSvg}
            disabled={!content}
          >
            <Download className="size-4" />
            SVG
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={copyLink}>
            {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
            Copy link
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
