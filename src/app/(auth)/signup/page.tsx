import { Suspense } from "react";
import Link from "next/link";
import { QrCode } from "lucide-react";
import { SignupForm } from "@/features/auth/signup-form";
import { APP_NAME } from "@/lib/constants";
import { Skeleton } from "@/components/ui/skeleton";

export default function SignupPage() {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-zinc-950 text-zinc-50 lg:flex lg:flex-col lg:justify-between lg:p-10">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              "radial-gradient(circle at 10% 80%, oklch(0.65 0.1 195 / 0.3), transparent 35%), radial-gradient(circle at 90% 30%, rgba(255,255,255,0.08), transparent 40%), linear-gradient(160deg, #09090b 0%, #18181b 55%, #09090b 100%)",
          }}
        />
        <Link
          href="/"
          className="relative flex items-center gap-2 font-heading text-sm font-semibold"
        >
          <span className="flex size-7 items-center justify-center rounded-md bg-zinc-50 text-zinc-950">
            <QrCode className="size-4" aria-hidden />
          </span>
          {APP_NAME}
        </Link>
        <div className="relative space-y-4">
          <p className="text-2xl font-semibold tracking-tight">
            Save QR codes to your account
          </p>
          <ul className="space-y-2 text-sm text-zinc-400">
            <li>• Generator stays free — no account required</li>
            <li>• Sign up to sync your library, favorites, and downloads</li>
            <li>• Organize codes with folders and tags</li>
          </ul>
        </div>
        <p className="relative text-xs text-zinc-500">
          Just need a file?{" "}
          <Link
            href="/template/custom"
            className="text-zinc-300 underline-offset-2 hover:underline"
          >
            Create a QR code
          </Link>
          .
        </p>
      </div>

      <div className="flex flex-col justify-center px-6 py-12 sm:px-10">
        <div className="mx-auto w-full max-w-sm space-y-6">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight">
              Create your account
            </h1>
            <p className="text-sm text-muted-foreground">
              Save and organize the QR codes you create.
            </p>
          </div>
          <Suspense fallback={<Skeleton className="h-80 w-full" />}>
            <SignupForm />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
