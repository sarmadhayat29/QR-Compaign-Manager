import { PageHeader } from "@/components/shared/page-header";
import { ProfileForm } from "@/features/library/profile-form";
import { getProfileAction } from "@/features/library/actions";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const result = await getProfileAction();

  return (
    <div>
      <PageHeader
        title="Profile"
        description="Your personal account details."
      />
      {result.ok ? (
        <ProfileForm profile={result.data} />
      ) : (
        <p className="text-sm text-destructive">{result.error}</p>
      )}
    </div>
  );
}
