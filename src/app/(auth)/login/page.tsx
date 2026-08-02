import { Suspense } from "react";
import Link from "next/link";
import { Activity } from "lucide-react";
import { LoginForm } from "@/features/auth/login-form";
import { APP_NAME, APP_TAGLINE } from "@/lib/constants";
import { Skeleton } from "@/components/ui/skeleton";

export default function LoginPage() {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-zinc-950 text-zinc-50 lg:flex lg:flex-col lg:justify-between lg:p-10">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, rgba(255,255,255,0.12), transparent 40%), radial-gradient(circle at 80% 0%, rgba(255,255,255,0.08), transparent 35%), linear-gradient(160deg, #09090b 0%, #18181b 55%, #09090b 100%)",
          }}
        />
        <Link href="/" className="relative flex items-center gap-2 text-sm font-semibold">
          <span className="flex size-7 items-center justify-center rounded-md bg-zinc-50 text-zinc-950">
            <Activity className="size-4" />
          </span>
          {APP_NAME}
        </Link>
        <div className="relative space-y-3">
          <p className="text-2xl font-semibold tracking-tight">
            Client reports without the spreadsheet scramble.
          </p>
          <p className="max-w-md text-sm text-zinc-400">{APP_TAGLINE}</p>
        </div>
        <p className="relative text-xs text-zinc-500">
          Printed QR redirects never die when you cancel. Trust is the product.
        </p>
      </div>

      <div className="flex flex-col justify-center px-6 py-12 sm:px-10">
        <div className="mx-auto w-full max-w-sm space-y-6">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
            <p className="text-sm text-muted-foreground">
              Access your agency workspace and campaign dashboard.
            </p>
          </div>
          <Suspense fallback={<Skeleton className="h-64 w-full" />}>
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
