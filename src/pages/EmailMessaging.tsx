import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  Edit,
  Inbox,
  Mail,
  Plus,
  RefreshCw,
  Send,
  Settings2,
  Star,
  Trash2,
} from "lucide-react";
import DashboardLayout from "@/layouts/DashboardLayout";
import { useConfirm } from "@/components/ConfirmDialog";
import { DirectMailComposeModal } from "@/components/email-campaigns/DirectMailComposeModal";
import { EmailComposeModal } from "@/components/email-campaigns/EmailComposeModal";
import { EmailStatsCards } from "@/components/email-campaigns/EmailStatsCards";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import {
  AdminDirectMailPayload,
  AdminMailMessage,
  createEmailCampaign,
  deleteEmailCampaign,
  EmailCampaign,
  EmailCampaignPayload,
  getAdminMailMessage,
  getAdminMailMessages,
  getAdminMailOutbox,
  getAdminMailPreferences,
  getEmailCampaigns,
  getMailAccounts,
  markAdminMailMessageRead,
  processAdminMailOutbox,
  sendAdminDirectMail,
  syncAdminMailInbox,
  updateAdminMailPreferences,
} from "@/services/api";

type Mode = "mailbox" | "campaigns";
type Folder = "inbox" | "sent" | "outbox";

const EmailMessaging = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const confirm = useConfirm();

  const [mode, setMode] = useState<Mode>("mailbox");
  const [folder, setFolder] = useState<Folder>("inbox");
  const [accountId, setAccountId] = useState<number | null>(null);
  const [selectedMessageId, setSelectedMessageId] = useState<number | null>(null);
  const [composeOpen, setComposeOpen] = useState(false);
  const [campaignComposeOpen, setCampaignComposeOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const [directSending, setDirectSending] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const deepMessageId = searchParams.get("message");
  const deepAccountId = searchParams.get("account");

  const { data: accounts = [] } = useQuery({
    queryKey: ["mail-accounts"],
    queryFn: getMailAccounts,
  });

  const { data: prefs } = useQuery({
    queryKey: ["mail-preferences"],
    queryFn: getAdminMailPreferences,
  });

  const activeAccounts = useMemo(() => accounts.filter((a) => a.is_active), [accounts]);

  useEffect(() => {
    if (accountId !== null) return;
    if (deepAccountId) {
      setAccountId(Number(deepAccountId));
      return;
    }
    if (prefs?.default_mail_account_id) {
      setAccountId(prefs.default_mail_account_id);
      return;
    }
    const system = activeAccounts.find((a) => a.is_system_default) ?? activeAccounts[0];
    if (system) setAccountId(system.id);
  }, [prefs, activeAccounts, accountId, deepAccountId]);

  useEffect(() => {
    if (deepMessageId) {
      setMode("mailbox");
      setFolder("inbox");
      setSelectedMessageId(Number(deepMessageId));
    }
  }, [deepMessageId]);

  const {
    data: messagesData,
    isLoading: messagesLoading,
    isFetching: messagesFetching,
    refetch: refetchMessages,
  } = useQuery({
    queryKey: ["admin-mail-messages", accountId, folder],
    queryFn: () =>
      getAdminMailMessages({
        account_id: accountId!,
        folder: folder === "outbox" ? "sent" : folder,
        per_page: 50,
      }),
    enabled: !!accountId && folder !== "outbox",
    refetchInterval: folder === "inbox" ? 30000 : false,
  });

  const {
    data: outboxData,
    isLoading: outboxLoading,
    refetch: refetchOutbox,
  } = useQuery({
    queryKey: ["admin-mail-outbox", accountId],
    queryFn: () => getAdminMailOutbox({ account_id: accountId!, per_page: 50 }),
    enabled: !!accountId && folder === "outbox",
  });

  const { data: selectedMessage, isLoading: messageLoading } = useQuery({
    queryKey: ["admin-mail-message", selectedMessageId],
    queryFn: () => getAdminMailMessage(selectedMessageId!),
    enabled: !!selectedMessageId && folder !== "outbox",
  });

  const {
    data: campaignsData,
    isLoading: campaignsLoading,
    isFetching: campaignsFetching,
    refetch: refetchCampaigns,
  } = useQuery({
    queryKey: ["email-campaigns"],
    queryFn: () => getEmailCampaigns({ per_page: 50 }),
    enabled: mode === "campaigns",
  });

  const campaigns = campaignsData?.data ?? [];
  const latestSent = campaigns.find((c) => c.sent) ?? null;
  const messages = messagesData?.data ?? [];
  const unread = messagesData?.meta?.unread ?? 0;
  const outbox = outboxData?.data ?? [];

  useEffect(() => {
    if (selectedMessage && !selectedMessage.is_read && selectedMessage.folder === "inbox") {
      void markAdminMailMessageRead(selectedMessage.id).then(() => {
        void queryClient.invalidateQueries({ queryKey: ["admin-mail-messages"] });
        void queryClient.invalidateQueries({ queryKey: ["admin-inbox-unread-count"] });
      });
    }
  }, [selectedMessage, queryClient]);

  const isMyDefault =
    !!accountId &&
    prefs?.is_personal_default &&
    prefs.default_mail_account_id === accountId;

  const handleSetMyDefault = async (enabled: boolean) => {
    if (!accountId) return;
    await updateAdminMailPreferences(enabled ? accountId : null);
    await queryClient.invalidateQueries({ queryKey: ["mail-preferences"] });
  };

  const handleSync = async () => {
    if (!accountId) return;
    setSyncing(true);
    try {
      if (folder === "outbox") {
        await processAdminMailOutbox({
          account_id: accountId,
          limit: 50,
          retry_failed: true,
        });
        await queryClient.invalidateQueries({ queryKey: ["admin-mail-outbox"] });
        await queryClient.invalidateQueries({ queryKey: ["admin-mail-messages"] });
      } else {
        await syncAdminMailInbox(accountId, 50, folder === "sent" ? "sent" : "inbox");
        await queryClient.invalidateQueries({ queryKey: ["admin-mail-messages"] });
        await queryClient.invalidateQueries({ queryKey: ["mail-accounts"] });
        if (folder === "inbox") {
          await queryClient.invalidateQueries({ queryKey: ["admin-inbox-unread-count"] });
        }
      }
    } finally {
      setSyncing(false);
    }
  };

  const syncLabel =
    folder === "outbox" ? "Process outbox" : folder === "sent" ? "Sync sent" : "Sync inbox";

  const handleDirectSend = async (payload: AdminDirectMailPayload) => {
    setDirectSending(true);
    try {
      const result = await sendAdminDirectMail(payload);
      if (result) {
        setComposeOpen(false);
        setFolder("sent");
        await queryClient.invalidateQueries({ queryKey: ["admin-mail-messages"] });
        await queryClient.invalidateQueries({ queryKey: ["admin-mail-outbox"] });
      }
    } finally {
      setDirectSending(false);
    }
  };

  const handleSaveDraft = async (payload: EmailCampaignPayload) => {
    setSaving(true);
    try {
      const result = await createEmailCampaign(payload);
      if (result) {
        setCampaignComposeOpen(false);
        await queryClient.invalidateQueries({ queryKey: ["email-campaigns"] });
        navigate(`/email-messaging/${result.id}`);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSendCampaign = async (payload: EmailCampaignPayload) => {
    setSending(true);
    try {
      const result = await createEmailCampaign(payload);
      if (result) {
        setCampaignComposeOpen(false);
        await queryClient.invalidateQueries({ queryKey: ["email-campaigns"] });
        navigate(`/email-messaging/${result.id}`);
      }
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (event: React.MouseEvent, campaign: EmailCampaign) => {
    event.stopPropagation();
    const ok = await confirm({
      title: "Delete campaign?",
      description: `Delete "${campaign.name ?? campaign.subject}"? This cannot be undone.`,
      confirmLabel: "Delete",
      variant: "destructive",
    });
    if (!ok) return;
    const deleted = await deleteEmailCampaign(campaign.id);
    if (deleted) {
      await queryClient.invalidateQueries({ queryKey: ["email-campaigns"] });
    }
  };

  const selectMessage = (message: AdminMailMessage) => {
    setSelectedMessageId(message.id);
    if (searchParams.has("message")) {
      const next = new URLSearchParams(searchParams);
      next.delete("message");
      next.delete("account");
      setSearchParams(next, { replace: true });
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-violet-500/20">
              <Mail className="h-6 w-6 text-violet-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Email messaging</h1>
              <p className="text-muted-foreground text-sm">
                Inbox, compose, and campaigns from your configured mailboxes
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" asChild>
              <Link to="/email-settings">
                <Settings2 className="h-4 w-4 mr-2" />
                Email settings
              </Link>
            </Button>
            {mode === "mailbox" ? (
              <>
                <Button variant="outline" onClick={handleSync} disabled={!accountId || syncing}>
                  <RefreshCw className={`h-4 w-4 mr-2 ${syncing ? "animate-spin" : ""}`} />
                  {syncing ? "Syncing..." : syncLabel}
                </Button>
                <Button
                  className="bg-violet-600 hover:bg-violet-700"
                  onClick={() => setComposeOpen(true)}
                  disabled={activeAccounts.length === 0}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Compose
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="outline"
                  onClick={() => refetchCampaigns()}
                  disabled={campaignsFetching}
                >
                  <RefreshCw
                    className={`h-4 w-4 mr-2 ${campaignsFetching ? "animate-spin" : ""}`}
                  />
                  Refresh
                </Button>
                <Button
                  className="bg-violet-600 hover:bg-violet-700"
                  onClick={() => setCampaignComposeOpen(true)}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  New campaign
                </Button>
              </>
            )}
          </div>
        </div>

        <div className="flex gap-2">
          <Button
            variant={mode === "mailbox" ? "default" : "outline"}
            className={mode === "mailbox" ? "bg-violet-600 hover:bg-violet-700" : ""}
            onClick={() => setMode("mailbox")}
          >
            <Inbox className="h-4 w-4 mr-2" />
            Mailbox
            {unread > 0 && mode !== "mailbox" ? (
              <Badge className="ml-2 bg-solana">{unread}</Badge>
            ) : null}
          </Button>
          <Button
            variant={mode === "campaigns" ? "default" : "outline"}
            className={mode === "campaigns" ? "bg-violet-600 hover:bg-violet-700" : ""}
            onClick={() => setMode("campaigns")}
          >
            <Send className="h-4 w-4 mr-2" />
            Campaigns
          </Button>
        </div>

        {mode === "mailbox" ? (
          <>
            {activeAccounts.length === 0 ? (
              <Alert className="border-violet-500/30 bg-violet-500/10">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>No mailboxes configured</AlertTitle>
                <AlertDescription>
                  Add an SMTP + IMAP account in{" "}
                  <Link to="/email-settings" className="underline">
                    Email settings
                  </Link>{" "}
                  to use the inbox and compose.
                </AlertDescription>
              </Alert>
            ) : (
              <div className="flex flex-col md:flex-row md:items-center gap-3">
                <div className="w-full md:w-80">
                  <Select
                    value={accountId ? String(accountId) : ""}
                    onValueChange={(v) => {
                      setAccountId(Number(v));
                      setSelectedMessageId(null);
                    }}
                  >
                    <SelectTrigger className="bg-white/5 border-white/10">
                      <SelectValue placeholder="Select mailbox" />
                    </SelectTrigger>
                    <SelectContent>
                      {activeAccounts.map((a) => (
                        <SelectItem key={a.id} value={String(a.id)}>
                          {a.name} · {a.from_address}
                          {a.is_system_default ? " (system)" : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Switch checked={isMyDefault} onCheckedChange={handleSetMyDefault} />
                  <Star className="h-4 w-4" />
                  Use as my default mailbox
                </div>
                {unread > 0 && (
                  <Badge className="bg-violet-600/30 text-violet-200 border-violet-500/30">
                    {unread} unread
                  </Badge>
                )}
              </div>
            )}

            <div className="flex gap-2">
              {(["inbox", "sent", "outbox"] as Folder[]).map((f) => (
                <Button
                  key={f}
                  size="sm"
                  variant={folder === f ? "default" : "outline"}
                  className={folder === f ? "bg-violet-600/80 hover:bg-violet-700" : ""}
                  onClick={() => {
                    setFolder(f);
                    setSelectedMessageId(null);
                    if (f === "outbox") void refetchOutbox();
                    else void refetchMessages();
                  }}
                >
                  {f === "inbox" ? "Inbox" : f === "sent" ? "Sent" : "Outbox"}
                </Button>
              ))}
            </div>

            <div className="grid lg:grid-cols-[340px_1fr] gap-4 min-h-[520px]">
              <Card className="glass-morphism border-white/10 overflow-hidden">
                <CardHeader className="py-3 px-4 border-b border-white/10">
                  <CardTitle className="text-base capitalize">{folder}</CardTitle>
                  <CardDescription>
                    {folder === "outbox"
                      ? "Queued and failed individual sends"
                      : "Select a message to read"}
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-0 max-h-[560px] overflow-y-auto">
                  {folder === "outbox" ? (
                    outboxLoading ? (
                      <div className="p-4 space-y-2">
                        <Skeleton className="h-12 w-full" />
                        <Skeleton className="h-12 w-full" />
                      </div>
                    ) : outbox.length === 0 ? (
                      <p className="p-6 text-sm text-muted-foreground text-center">Outbox empty</p>
                    ) : (
                      outbox.map((row) => (
                        <div
                          key={row.id}
                          className="px-4 py-3 border-b border-white/5 text-sm space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium truncate">{row.subject}</span>
                            <Badge variant="outline">{row.status}</Badge>
                          </div>
                          <p className="text-xs text-muted-foreground truncate">
                            To: {row.to.join(", ")}
                          </p>
                          {row.error && (
                            <p className="text-xs text-red-400 truncate">{row.error}</p>
                          )}
                        </div>
                      ))
                    )
                  ) : messagesLoading || messagesFetching ? (
                    <div className="p-4 space-y-2">
                      <Skeleton className="h-14 w-full" />
                      <Skeleton className="h-14 w-full" />
                    </div>
                  ) : messages.length === 0 ? (
                    <p className="p-6 text-sm text-muted-foreground text-center">
                      No messages.{" "}
                      {folder === "inbox"
                        ? "Try Sync inbox."
                        : folder === "sent"
                          ? "Try Sync sent."
                          : "Try Process outbox."}
                    </p>
                  ) : (
                    messages.map((message) => (
                      <button
                        key={message.id}
                        type="button"
                        onClick={() => selectMessage(message)}
                        className={cn(
                          "w-full text-left px-4 py-3 border-b border-white/5 hover:bg-white/5 transition-colors",
                          selectedMessageId === message.id && "bg-violet-500/10",
                          !message.is_read && folder === "inbox" && "font-semibold"
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="truncate text-sm">
                            {folder === "sent"
                              ? (message.to_addresses?.[0] ?? "—")
                              : message.from_address || "Unknown"}
                          </span>
                          {!message.is_read && folder === "inbox" && (
                            <span className="h-2 w-2 rounded-full bg-solana shrink-0 mt-1.5" />
                          )}
                        </div>
                        <p className="text-sm truncate">{message.subject || "(no subject)"}</p>
                        <p className="text-xs text-muted-foreground truncate">
                          {message.snippet || " "}
                        </p>
                      </button>
                    ))
                  )}
                </CardContent>
              </Card>

              <Card className="glass-morphism border-white/10 min-h-[520px]">
                <CardContent className="p-6">
                  {folder === "outbox" ? (
                    <p className="text-muted-foreground text-sm">
                      Outbox items are listed on the left. Successful sends also appear under Sent.
                    </p>
                  ) : !selectedMessageId ? (
                    <div className="h-full min-h-[400px] flex items-center justify-center text-muted-foreground text-sm">
                      Select a message
                    </div>
                  ) : messageLoading || !selectedMessage ? (
                    <div className="space-y-3">
                      <Skeleton className="h-8 w-2/3" />
                      <Skeleton className="h-4 w-1/3" />
                      <Skeleton className="h-40 w-full" />
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div>
                        <h2 className="text-xl font-semibold">
                          {selectedMessage.subject || "(no subject)"}
                        </h2>
                        <p className="text-sm text-muted-foreground mt-1">
                          From: {selectedMessage.from_address || "—"}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          To: {(selectedMessage.to_addresses || []).join(", ") || "—"}
                        </p>
                        {(selectedMessage.cc_addresses || []).length > 0 && (
                          <p className="text-sm text-muted-foreground">
                            Cc: {selectedMessage.cc_addresses.join(", ")}
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground mt-1">
                          {selectedMessage.received_at
                            ? new Date(selectedMessage.received_at).toLocaleString()
                            : selectedMessage.sent_at
                              ? new Date(selectedMessage.sent_at).toLocaleString()
                              : ""}
                        </p>
                      </div>
                      <div className="border-t border-white/10 pt-4 prose prose-invert max-w-none text-sm">
                        {selectedMessage.body_html ? (
                          <div
                            dangerouslySetInnerHTML={{ __html: selectedMessage.body_html }}
                          />
                        ) : (
                          <pre className="whitespace-pre-wrap font-sans">
                            {selectedMessage.body_text || "(empty)"}
                          </pre>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </>
        ) : (
          <>
            <Alert className="border-violet-500/30 bg-violet-500/10">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Queued delivery</AlertTitle>
              <AlertDescription>
                Campaigns and individual sends are drained by the notification queue cron
                (`notifications:process-pending-queues`).
              </AlertDescription>
            </Alert>

            {latestSent ? (
              <div className="space-y-4">
                <Card className="glass-morphism border-violet-500/30">
                  <CardContent className="py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                    <div>
                      <Badge className="mb-2 bg-violet-500/20 text-violet-300">Latest queued</Badge>
                      <p className="font-semibold">{latestSent.name ?? latestSent.subject}</p>
                      <p className="text-sm text-muted-foreground">
                        {latestSent.sent_at
                          ? new Date(latestSent.sent_at).toLocaleString()
                          : latestSent.campaign_key}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      onClick={() => navigate(`/email-messaging/${latestSent.id}`)}
                    >
                      View details
                    </Button>
                  </CardContent>
                </Card>
                <EmailStatsCards campaign={latestSent} />
              </div>
            ) : null}

            <Card className="glass-morphism border-white/10">
              <CardHeader>
                <CardTitle>All campaigns</CardTitle>
                <CardDescription>
                  Click a row to view delivery stats. Drafts can be queued from the detail page.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {campaignsLoading ? (
                  <div className="space-y-3">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Campaign</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Audience</TableHead>
                        <TableHead>Stats</TableHead>
                        <TableHead>Updated</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {campaigns.map((campaign) => (
                        <TableRow
                          key={campaign.id}
                          className="cursor-pointer"
                          onClick={() => navigate(`/email-messaging/${campaign.id}`)}
                        >
                          <TableCell>
                            <div className="font-medium">
                              {campaign.name ?? campaign.subject}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {campaign.campaign_key}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={campaign.sent ? "default" : "outline"}>
                              {campaign.sent ? "Queued" : "Draft"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {campaign.target === "all"
                              ? "All users"
                              : campaign.target === "selected"
                                ? `${campaign.user_ids?.length ?? 0} selected`
                                : campaign.search || "Filtered"}
                          </TableCell>
                          <TableCell>
                            {campaign.sent ? (
                              <div className="grid gap-1 text-xs text-muted-foreground">
                                <span>
                                  Queued: {campaign.stats?.sent ?? campaign.recipient_count ?? 0}
                                </span>
                                <span>Delivered: {campaign.stats?.delivered ?? 0}</span>
                                <span>CTR: {campaign.stats?.ctr_rate ?? 0}%</span>
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground">Not queued</span>
                            )}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {campaign.updated_at
                              ? new Date(campaign.updated_at).toLocaleString()
                              : "—"}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  navigate(`/email-messaging/${campaign.id}`);
                                }}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={(event) => handleDelete(event, campaign)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                      {campaigns.length === 0 ? (
                        <TableRow>
                          <TableCell
                            colSpan={6}
                            className="text-center text-muted-foreground py-8"
                          >
                            No campaigns yet. Click “New campaign” to compose one.
                          </TableCell>
                        </TableRow>
                      ) : null}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>

      <DirectMailComposeModal
        open={composeOpen}
        onOpenChange={setComposeOpen}
        accounts={accounts}
        defaultAccountId={accountId}
        sending={directSending}
        onSend={handleDirectSend}
      />

      <EmailComposeModal
        open={campaignComposeOpen}
        onOpenChange={setCampaignComposeOpen}
        saving={saving}
        sending={sending}
        onSaveDraft={handleSaveDraft}
        onSend={handleSendCampaign}
        mailAccounts={activeAccounts}
        defaultMailAccountId={
          prefs?.default_mail_account_id ??
          activeAccounts.find((a) => a.is_system_default)?.id ??
          null
        }
      />
    </DashboardLayout>
  );
};

export default EmailMessaging;
