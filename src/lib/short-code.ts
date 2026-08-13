import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { randomShortCode } from "@/lib/slug";

type CodeLookup = {
  from: (table: string) => {
    select: (columns: string) => {
      eq: (column: string, value: string) => {
        maybeSingle: () => PromiseLike<{ data: unknown }>;
      };
    };
  };
};

function asLookup(client: object): CodeLookup {
  return client as CodeLookup;
}

async function lookupClient(): Promise<CodeLookup> {
  try {
    return asLookup(createAdminClient());
  } catch {
    return asLookup(await createClient());
  }
}

async function isTaken(client: CodeLookup, code: string): Promise<boolean> {
  const [library, campaign] = await Promise.all([
    client.from("saved_qr_codes").select("id").eq("short_code", code).maybeSingle(),
    client.from("campaigns").select("id").eq("short_code", code).maybeSingle(),
  ]);
  return Boolean(library.data || campaign.data);
}

/**
 * /r/{code} is a single namespace shared by library QRs and campaigns.
 * Uniqueness must be checked in both tables or a scan can hit the wrong row.
 */
export async function isRedirectShortCodeTaken(code: string): Promise<boolean> {
  return isTaken(await lookupClient(), code);
}

export async function allocateUniqueShortCode(): Promise<string> {
  const client = await lookupClient();
  for (let i = 0; i < 8; i += 1) {
    const code = randomShortCode(8);
    if (!(await isTaken(client, code))) return code;
  }
  return randomShortCode(12);
}
