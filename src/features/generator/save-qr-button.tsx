"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { BookmarkPlus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { saveQrCodeAction, updateDynamicQrAction } from "@/features/library/actions";
import type { SavedQrCode } from "@/features/library/types";
import type {
  QrContentType,
  QrFieldMap,
  QrStyleOptions,
} from "@/features/generator/types";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/env";
import { historyLabel } from "@/features/generator/history";
import type { QrKind } from "@/lib/qr";

interface SaveQrButtonProps {
  type: QrContentType;
  fields: QrFieldMap[QrContentType];
  style: QrStyleOptions;
  payload: string;
  previewUrl: string | null;
  disabled?: boolean;
  qrKind?: QrKind;
  shortCode?: string | null;
  savedId?: string | null;
  onSaved?: (item: SavedQrCode) => void;
}

export function SaveQrButton({
  type,
  fields,
  style,
  payload,
  previewUrl,
  disabled,
  qrKind = "static",
  shortCode = null,
  savedId = null,
  onSaved,
}: SaveQrButtonProps) {
  const [signedIn, setSignedIn] = useState<boolean | null>(() =>
    isSupabaseConfigured() ? null : false,
  );
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      return;
    }
    let cancelled = false;
    const supabase = createClient();
    void supabase.auth.getSession().then(({ data }) => {
      if (!cancelled) setSignedIn(Boolean(data.session));
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setSignedIn(Boolean(session));
    });
    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, []);

  if (signedIn === null) {
    return (
      <Button type="button" variant="outline" size="lg" disabled className="w-full sm:w-auto">
        <Loader2 className="size-3.5 animate-spin" />
        Checking account…
      </Button>
    );
  }

  if (!signedIn) {
    return (
      <Button
        type="button"
        variant="outline"
        size="lg"
        className="w-full sm:w-auto"
        nativeButton={false} render={<Link href="/login?next=/template/custom" />}
      >
        <BookmarkPlus className="size-3.5" />
        {qrKind === "dynamic" ? "Sign in to create dynamic QR" : "Sign in to save"}
      </Button>
    );
  }

  return (
    <Button
      type="button"
      variant="secondary"
      size="lg"
      className="w-full sm:w-auto"
      disabled={disabled || pending || !payload}
      onClick={() => {
        startTransition(async () => {
          if (savedId && qrKind === "dynamic") {
            const dest = (fields as { url?: string }).url ?? payload;
            const result = await updateDynamicQrAction({
              id: savedId,
              destinationUrl: dest,
            });
            if (!result.ok) {
              toast.error(result.error);
              return;
            }
            onSaved?.(result.data);
            toast.success("Destination updated");
            return;
          }

          const result = await saveQrCodeAction({
            label: historyLabel(
              type,
              (fields as { url?: string }).url || payload,
            ),
            contentType: type,
            payload,
            fields,
            style,
            previewDataUrl: previewUrl,
            qrKind,
            shortCode,
          });
          if (!result.ok) {
            toast.error(result.error);
            return;
          }
          onSaved?.(result.data);
          toast.success(
            qrKind === "dynamic"
              ? "Dynamic QR saved — destination can change later"
              : "Saved to your account",
            {
              action: {
                label: "Open library",
                onClick: () => {
                  window.location.href = `/my-qr/${result.data.id}`;
                },
              },
            },
          );
        });
      }}
    >
      {pending ? (
        <Loader2 className="size-3.5 animate-spin" />
      ) : (
        <BookmarkPlus className="size-3.5" />
      )}
      {savedId && qrKind === "dynamic"
        ? "Update destination"
        : qrKind === "dynamic"
          ? "Save dynamic QR"
          : "Save to account"}
    </Button>
  );
}
