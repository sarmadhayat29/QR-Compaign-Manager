"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { BookmarkPlus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { saveQrCodeAction } from "@/features/library/actions";
import type {
  QrContentType,
  QrFieldMap,
  QrStyleOptions,
} from "@/features/generator/types";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/env";
import { historyLabel } from "@/features/generator/history";

interface SaveQrButtonProps {
  type: QrContentType;
  fields: QrFieldMap[QrContentType];
  style: QrStyleOptions;
  payload: string;
  previewUrl: string | null;
  disabled?: boolean;
}

export function SaveQrButton({
  type,
  fields,
  style,
  payload,
  previewUrl,
  disabled,
}: SaveQrButtonProps) {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setSignedIn(false);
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
        nativeButton={false} render={<Link href="/login?next=/my-qr" />}
      >
        <BookmarkPlus className="size-3.5" />
        Sign in to save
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
          const result = await saveQrCodeAction({
            label: historyLabel(type, payload),
            contentType: type,
            payload,
            fields,
            style,
            previewDataUrl: previewUrl,
          });
          if (!result.ok) {
            toast.error(result.error);
            return;
          }
          toast.success("Saved to your account", {
            action: {
              label: "Open library",
              onClick: () => {
                window.location.href = "/my-qr";
              },
            },
          });
        });
      }}
    >
      {pending ? (
        <Loader2 className="size-3.5 animate-spin" />
      ) : (
        <BookmarkPlus className="size-3.5" />
      )}
      Save to account
    </Button>
  );
}
