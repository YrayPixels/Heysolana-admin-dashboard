import React, { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Mail, Plus, RefreshCw, Star, Trash2, Zap } from "lucide-react";
import DashboardLayout from "@/layouts/DashboardLayout";
import { useConfirm } from "@/components/ConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  createMailAccount,
  deleteMailAccount,
  getMailAccounts,
  MailAccount,
  MailAccountPayload,
  setSystemDefaultMailAccount,
  testMailAccountConnection,
  updateMailAccount,
} from "@/services/api";

const emptyForm: MailAccountPayload = {
  name: "",
  from_address: "",
  from_name: "",
  mailer: "smtp",
  scheme: "ssl",
  host: "",
  port: 465,
  username: "",
  password: "",
  imap_host: "",
  imap_port: 993,
  imap_encryption: "ssl",
  imap_username: "",
  imap_password: "",
  is_active: true,
  is_system_default: false,
};

const EmailSettings = () => {
  const queryClient = useQueryClient();
  const confirm = useConfirm();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<MailAccount | null>(null);
  const [form, setForm] = useState<MailAccountPayload>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);

  const { data: accounts = [], isLoading, isFetching, refetch } = useQuery({
    queryKey: ["mail-accounts"],
    queryFn: getMailAccounts,
  });

  useEffect(() => {
    if (!open) {
      setEditing(null);
      setForm(emptyForm);
    }
  }, [open]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...emptyForm,
      is_system_default: accounts.length === 0,
    });
    setOpen(true);
  };

  const openEdit = (account: MailAccount) => {
    setEditing(account);
    setForm({
      name: account.name,
      from_address: account.from_address,
      from_name: account.from_name ?? "",
      mailer: account.mailer || "smtp",
      scheme: account.scheme || "",
      host: account.host ?? "",
      port: account.port ?? 465,
      username: account.username ?? "",
      password: "",
      imap_host: account.imap_host ?? "",
      imap_port: account.imap_port ?? 993,
      imap_encryption: account.imap_encryption || "ssl",
      imap_username: account.imap_username ?? "",
      imap_password: "",
      is_active: account.is_active,
    });
    setOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload: MailAccountPayload = {
        ...form,
        port: form.port ? Number(form.port) : null,
        imap_port: form.imap_port ? Number(form.imap_port) : null,
      };
      if (!payload.password) delete payload.password;
      if (!payload.imap_password) delete payload.imap_password;

      const result = editing
        ? await updateMailAccount(editing.id, payload)
        : await createMailAccount(payload);

      if (result) {
        setOpen(false);
        await queryClient.invalidateQueries({ queryKey: ["mail-accounts"] });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    try {
      await testMailAccountConnection(editing?.id ?? null, {
        ...form,
        port: form.port ? Number(form.port) : null,
        imap_port: form.imap_port ? Number(form.imap_port) : null,
        test_smtp: true,
        test_imap: true,
      });
    } finally {
      setTesting(false);
    }
  };

  const handleDelete = async (account: MailAccount) => {
    const ok = await confirm({
      title: "Delete mail account?",
      description: `Delete "${account.name}" (${account.from_address})? This cannot be undone.`,
      confirmLabel: "Delete",
      variant: "destructive",
    });
    if (!ok) return;
    const deleted = await deleteMailAccount(account.id);
    if (deleted) {
      await queryClient.invalidateQueries({ queryKey: ["mail-accounts"] });
    }
  };

  const handleSetDefault = async (account: MailAccount) => {
    const result = await setSystemDefaultMailAccount(account.id);
    if (result) {
      await queryClient.invalidateQueries({ queryKey: ["mail-accounts"] });
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-violet-500/20">
              <Mail className="h-6 w-6 text-violet-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Email settings</h1>
              <p className="text-muted-foreground text-sm">
                Manage SMTP + IMAP mailboxes. The system default powers transactional emails.
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
              <RefreshCw className={`h-4 w-4 mr-2 ${isFetching ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <Button className="bg-violet-600 hover:bg-violet-700" onClick={openCreate}>
              <Plus className="h-4 w-4 mr-2" />
              Add mailbox
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-28 w-full" />
          </div>
        ) : accounts.length === 0 ? (
          <Card className="glass-morphism border-white/10">
            <CardContent className="py-12 text-center text-muted-foreground">
              No mail accounts yet. Add your first SMTP + IMAP mailbox.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {accounts.map((account) => (
              <Card key={account.id} className="glass-morphism border-white/10">
                <CardHeader className="pb-3">
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                    <div>
                      <CardTitle className="flex items-center gap-2 text-lg">
                        {account.name}
                        {account.is_system_default && (
                          <Badge className="bg-violet-600/30 text-violet-200 border-violet-500/30">
                            System default
                          </Badge>
                        )}
                        {!account.is_active && (
                          <Badge variant="outline" className="border-white/20 text-muted-foreground">
                            Inactive
                          </Badge>
                        )}
                      </CardTitle>
                      <CardDescription className="mt-1">
                        {account.from_name ? `${account.from_name} · ` : ""}
                        {account.from_address}
                      </CardDescription>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {!account.is_system_default && account.is_active && (
                        <Button variant="outline" size="sm" onClick={() => handleSetDefault(account)}>
                          <Star className="h-4 w-4 mr-1" />
                          Set default
                        </Button>
                      )}
                      <Button variant="outline" size="sm" onClick={() => openEdit(account)}>
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-red-400 border-red-500/30"
                        onClick={() => handleDelete(account)}
                        disabled={account.is_system_default}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground grid md:grid-cols-2 gap-2">
                  <div>
                    SMTP: {account.host || "—"}:{account.port || "—"} ({account.scheme || "none"})
                  </div>
                  <div>
                    IMAP:{" "}
                    {account.has_imap
                      ? `${account.imap_host}:${account.imap_port || 993}`
                      : "Not configured"}
                  </div>
                  {account.last_imap_synced_at && (
                    <div className="md:col-span-2">
                      Last inbox sync: {new Date(account.last_imap_synced_at).toLocaleString()}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-zinc-950 border-white/10">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit mailbox" : "Add mailbox"}</DialogTitle>
            <DialogDescription>
              Configure SMTP for sending and IMAP for the admin inbox.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-2">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Display name</Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="bg-white/5 border-white/10"
                  placeholder="Support"
                />
              </div>
              <div className="space-y-2">
                <Label>From name</Label>
                <Input
                  value={form.from_name ?? ""}
                  onChange={(e) => setForm((f) => ({ ...f, from_name: e.target.value }))}
                  className="bg-white/5 border-white/10"
                  placeholder="HeySolana"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>From address</Label>
              <Input
                type="email"
                value={form.from_address}
                onChange={(e) => setForm((f) => ({ ...f, from_address: e.target.value }))}
                className="bg-white/5 border-white/10"
                placeholder="noreply@example.com"
              />
            </div>

            <div className="pt-2 border-t border-white/10">
              <p className="text-sm font-medium mb-3">SMTP</p>
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Mailer</Label>
                  <Select
                    value={form.mailer || "smtp"}
                    onValueChange={(v) => setForm((f) => ({ ...f, mailer: v }))}
                  >
                    <SelectTrigger className="bg-white/5 border-white/10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="smtp">SMTP</SelectItem>
                      <SelectItem value="log">Log</SelectItem>
                      <SelectItem value="sendmail">Sendmail</SelectItem>
                      <SelectItem value="array">Array</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Encryption</Label>
                  <Select
                    value={form.scheme || "none"}
                    onValueChange={(v) =>
                      setForm((f) => ({ ...f, scheme: v === "none" ? "" : v }))
                    }
                  >
                    <SelectTrigger className="bg-white/5 border-white/10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      <SelectItem value="ssl">SSL</SelectItem>
                      <SelectItem value="tls">TLS</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Host</Label>
                  <Input
                    value={form.host ?? ""}
                    onChange={(e) => setForm((f) => ({ ...f, host: e.target.value }))}
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Port</Label>
                  <Input
                    type="number"
                    value={form.port ?? ""}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        port: e.target.value === "" ? null : Number(e.target.value),
                      }))
                    }
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Username</Label>
                  <Input
                    value={form.username ?? ""}
                    onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))}
                    className="bg-white/5 border-white/10"
                    autoComplete="off"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Password {editing ? "(leave blank to keep)" : ""}</Label>
                  <Input
                    type="password"
                    value={form.password ?? ""}
                    onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                    className="bg-white/5 border-white/10"
                    autoComplete="new-password"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-white/10">
              <p className="text-sm font-medium mb-3">IMAP (inbox)</p>
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>IMAP host</Label>
                  <Input
                    value={form.imap_host ?? ""}
                    onChange={(e) => setForm((f) => ({ ...f, imap_host: e.target.value }))}
                    className="bg-white/5 border-white/10"
                    placeholder="Same as SMTP host often works"
                  />
                </div>
                <div className="space-y-2">
                  <Label>IMAP port</Label>
                  <Input
                    type="number"
                    value={form.imap_port ?? ""}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        imap_port: e.target.value === "" ? null : Number(e.target.value),
                      }))
                    }
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div className="space-y-2">
                  <Label>IMAP encryption</Label>
                  <Select
                    value={form.imap_encryption || "ssl"}
                    onValueChange={(v) => setForm((f) => ({ ...f, imap_encryption: v }))}
                  >
                    <SelectTrigger className="bg-white/5 border-white/10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ssl">SSL</SelectItem>
                      <SelectItem value="tls">TLS</SelectItem>
                      <SelectItem value="none">None</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>IMAP username</Label>
                  <Input
                    value={form.imap_username ?? ""}
                    onChange={(e) => setForm((f) => ({ ...f, imap_username: e.target.value }))}
                    className="bg-white/5 border-white/10"
                    placeholder="Defaults to SMTP username"
                    autoComplete="off"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label>IMAP password {editing ? "(leave blank to keep / use SMTP)" : ""}</Label>
                  <Input
                    type="password"
                    value={form.imap_password ?? ""}
                    onChange={(e) => setForm((f) => ({ ...f, imap_password: e.target.value }))}
                    className="bg-white/5 border-white/10"
                    autoComplete="new-password"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/10">
              <div className="flex items-center gap-2">
                <Switch
                  checked={!!form.is_active}
                  onCheckedChange={(v) => setForm((f) => ({ ...f, is_active: v }))}
                />
                <Label>Active</Label>
              </div>
              {!editing && (
                <div className="flex items-center gap-2">
                  <Switch
                    checked={!!form.is_system_default}
                    onCheckedChange={(v) => setForm((f) => ({ ...f, is_system_default: v }))}
                  />
                  <Label>System default</Label>
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={handleTest} disabled={testing || saving}>
              <Zap className="h-4 w-4 mr-2" />
              {testing ? "Testing..." : "Test connection"}
            </Button>
            <Button
              className="bg-violet-600 hover:bg-violet-700"
              onClick={handleSave}
              disabled={saving || !form.name.trim() || !form.from_address.trim()}
            >
              <CheckCircle2 className="h-4 w-4 mr-2" />
              {saving ? "Saving..." : "Save mailbox"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default EmailSettings;
