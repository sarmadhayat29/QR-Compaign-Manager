"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  createInviteAction,
  revokeInviteAction,
  type InviteRow,
} from "@/features/team/actions";
import type { AgencyMember, MemberRole } from "@/types";
import { MEMBER_ROLE_LABELS } from "@/lib/constants";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

interface TeamManagerProps {
  members: AgencyMember[];
  invites: InviteRow[];
  canInvite: boolean;
  appUrl: string;
}

export function TeamManager({
  members,
  invites,
  canInvite,
  appUrl,
}: TeamManagerProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<MemberRole>("account_manager");
  const [loading, setLoading] = useState(false);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  async function onInvite() {
    setLoading(true);
    const result = await createInviteAction({ email, role });
    setLoading(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Invite created — copy the link and send it to your teammate");
    setEmail("");
    router.refresh();
  }

  async function copyInvite(invite: InviteRow) {
    const url = `${appUrl}/invite/${invite.token}`;
    await navigator.clipboard.writeText(url);
    setCopiedToken(invite.token);
    toast.success("Invite link copied");
    setTimeout(() => setCopiedToken(null), 1500);
  }

  async function onRevoke(id: string) {
    const result = await revokeInviteAction(id);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Invite revoked");
    router.refresh();
  }

  return (
    <div className="space-y-8">
      <div className="rounded-xl border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Member</TableHead>
              <TableHead>Role</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {members.map((m) => (
              <TableRow key={m.id}>
                <TableCell>{m.display_name ?? m.user_id.slice(0, 8)}</TableCell>
                <TableCell>
                  <Badge variant="secondary">
                    {MEMBER_ROLE_LABELS[m.role] ?? m.role}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {canInvite ? (
        <div className="space-y-4 rounded-xl border border-border p-4">
          <div>
            <h2 className="text-sm font-semibold">Invite teammate</h2>
            <p className="text-sm text-muted-foreground">
              No paid email required — copy the invite link and share it.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-[1fr_180px_auto]">
            <div className="space-y-2">
              <Label htmlFor="invite-email">Email</Label>
              <Input
                id="invite-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="am@agency.com"
              />
            </div>
            <div className="space-y-2">
              <Label>Role</Label>
              <Select
                value={role}
                onValueChange={(v) => setRole((v as MemberRole) ?? "account_manager")}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="account_manager">Account Manager</SelectItem>
                  <SelectItem value="designer">Designer</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <Button onClick={onInvite} disabled={loading || !email}>
                {loading ? "Creating…" : "Create invite"}
              </Button>
            </div>
          </div>

          {invites.length > 0 ? (
            <div className="space-y-2">
              <h3 className="text-sm font-medium">Pending invites</h3>
              {invites.map((invite) => (
                <div
                  key={invite.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/40 px-3 py-2 text-sm"
                >
                  <div>
                    <p className="font-medium">{invite.email}</p>
                    <p className="text-xs text-muted-foreground">
                      {MEMBER_ROLE_LABELS[invite.role] ?? invite.role}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => copyInvite(invite)}
                    >
                      {copiedToken === invite.token ? (
                        <Check className="size-4" />
                      ) : (
                        <Copy className="size-4" />
                      )}
                      Copy link
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => onRevoke(invite.id)}
                    >
                      Revoke
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
