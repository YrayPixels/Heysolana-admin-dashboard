import React, { useEffect, useState } from "react";
import { Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { AdminDirectMailPayload, MailAccount } from "@/services/api";

function parseEmails(raw: string): string[] {
  return raw
    .split(/[,;\s]+/)
    .map((e) => e.trim().toLowerCase())
    .filter((e) => e.includes("@"));
}

interface DirectMailComposeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accounts: MailAccount[];
  defaultAccountId: number | null;
  sending: boolean;
  onSend: (payload: AdminDirectMailPayload) => Promise<void>;
  initialTo?: string;
  initialSubject?: string;
}

export const DirectMailComposeModal = ({
  open,
  onOpenChange,
  accounts,
  defaultAccountId,
  sending,
  onSend,
  initialTo = "",
  initialSubject = "",
}: DirectMailComposeModalProps) => {
  const activeAccounts = accounts.filter((a) => a.is_active);
  const [accountId, setAccountId] = useState<string>("");
  const [to, setTo] = useState("");
  const [cc, setCc] = useState("");
  const [bcc, setBcc] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");

  useEffect(() => {
    if (!open) return;
    const preferred =
      (defaultAccountId && activeAccounts.find((a) => a.id === defaultAccountId)?.id) ||
      activeAccounts.find((a) => a.is_system_default)?.id ||
      activeAccounts[0]?.id;
    setAccountId(preferred ? String(preferred) : "");
    setTo(initialTo);
    setCc("");
    setBcc("");
    setSubject(initialSubject);
    setBody("");
  }, [open, defaultAccountId, accounts, initialTo, initialSubject]);

  const handleSend = async () => {
    const toList = parseEmails(to);
    if (!accountId) {
      toast.error("Select a from mailbox");
      return;
    }
    if (toList.length === 0) {
      toast.error("Add at least one valid To address");
      return;
    }
    if (!subject.trim()) {
      toast.error("Subject is required");
      return;
    }
    if (!body.trim()) {
      toast.error("Message body is required");
      return;
    }

    await onSend({
      mail_account_id: Number(accountId),
      to: toList,
      cc: parseEmails(cc),
      bcc: parseEmails(bcc),
      subject: subject.trim(),
      body_text: body,
      send_now: true,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl bg-zinc-950 border-white/10">
        <DialogHeader>
          <DialogTitle>New email</DialogTitle>
          <DialogDescription>
            Send from a configured mailbox. Multiple To / Cc / Bcc addresses are supported
            (comma-separated).
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label>From</Label>
            <Select value={accountId} onValueChange={setAccountId}>
              <SelectTrigger className="bg-white/5 border-white/10">
                <SelectValue placeholder="Select mailbox" />
              </SelectTrigger>
              <SelectContent>
                {activeAccounts.map((a) => (
                  <SelectItem key={a.id} value={String(a.id)}>
                    {a.name} ({a.from_address})
                    {a.is_system_default ? " · default" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>To</Label>
            <Input
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="bg-white/5 border-white/10"
              placeholder="user@example.com, other@example.com"
            />
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Cc</Label>
              <Input
                value={cc}
                onChange={(e) => setCc(e.target.value)}
                className="bg-white/5 border-white/10"
                placeholder="optional"
              />
            </div>
            <div className="space-y-2">
              <Label>Bcc</Label>
              <Input
                value={bcc}
                onChange={(e) => setBcc(e.target.value)}
                className="bg-white/5 border-white/10"
                placeholder="optional"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Subject</Label>
            <Input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="bg-white/5 border-white/10"
            />
          </div>
          <div className="space-y-2">
            <Label>Message</Label>
            <Textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="bg-white/5 border-white/10 min-h-[180px]"
              placeholder="Write your message…"
            />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={sending}>
            <X className="h-4 w-4 mr-2" />
            Cancel
          </Button>
          <Button
            className="bg-violet-600 hover:bg-violet-700"
            onClick={handleSend}
            disabled={sending || activeAccounts.length === 0}
          >
            <Send className="h-4 w-4 mr-2" />
            {sending ? "Sending..." : "Send"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
