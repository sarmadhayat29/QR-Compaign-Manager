import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

async function getShellContext() {
  if (!isSupabaseConfigured()) {
    return { email: null as string | null, agencyName: null as string | null };
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { email: null, agencyName: null };
    }

    const { data: membership } = await supabase
      .from("agency_members")
      .select("agency_id, agencies(name)")
      .eq("user_id", user.id)
      .limit(1)
      .maybeSingle();

    const agency = membership?.agencies as
      | { name: string }
      | { name: string }[]
      | null
      | undefined;
    const agencyName = Array.isArray(agency)
      ? (agency[0]?.name ?? null)
      : (agency?.name ?? null);

    return { email: user.email ?? null, agencyName };
  } catch {
    return { email: null, agencyName: null };
  }
}

export default async function AppShellLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { email, agencyName } = await getShellContext();

  return (
    <div className="flex min-h-screen bg-background">
      <div className="hidden md:flex">
        <AppSidebar />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader email={email} agencyName={agencyName} />
        <main className="flex-1 overflow-x-hidden overflow-y-auto p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
