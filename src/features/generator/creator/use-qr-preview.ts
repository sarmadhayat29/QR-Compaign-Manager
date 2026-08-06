"use client";

import { useEffect, useState, useTransition } from "react";
import type { QrErrorCorrectionLevel } from "@/lib/qr";
import { composeQrPng } from "../compose";
import type { QrStyleOptions } from "../types";

export interface QrPreviewState {
  previewUrl: string | null;
  pending: boolean;
  error: string | null;
}

/**
 * Debounced, cancellable live QR preview. Regenerates whenever the encoded
 * content, style, or logo changes. Preview is capped at 640px for snappy
 * updates; exports re-render at the full selected size.
 */
export function useQrPreview(
  content: string,
  validationError: string | null,
  style: QrStyleOptions,
  logoDataUrl: string | null,
): QrPreviewState {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    let cancelled = false;

    // Nothing valid to encode yet — clear on the next tick (avoids a
    // synchronous setState in the effect body).
    if (!content || validationError) {
      const clearTimer = window.setTimeout(() => {
        if (cancelled) return;
        setPreviewUrl(null);
        setError(null);
      }, 0);
      return () => {
        cancelled = true;
        window.clearTimeout(clearTimer);
      };
    }

    const timer = window.setTimeout(() => {
      startTransition(async () => {
        try {
          const ecl: QrErrorCorrectionLevel =
            logoDataUrl &&
            (style.errorCorrectionLevel === "L" ||
              style.errorCorrectionLevel === "M")
              ? "H"
              : style.errorCorrectionLevel;

          const url = await composeQrPng(
            content,
            {
              ...style,
              size: Math.min(style.size, 640),
              errorCorrectionLevel: ecl,
            },
            logoDataUrl ? { dataUrl: logoDataUrl } : null,
          );
          if (!cancelled) {
            setPreviewUrl(url);
            setError(null);
          }
        } catch (e) {
          if (!cancelled) {
            setPreviewUrl(null);
            setError(
              e instanceof Error ? e.message : "Failed to generate QR code.",
            );
          }
        }
      });
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [content, validationError, style, logoDataUrl]);

  return { previewUrl, pending, error };
}
