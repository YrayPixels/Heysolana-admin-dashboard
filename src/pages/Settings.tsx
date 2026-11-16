import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Save, Percent, Wallet, Truck, ArrowLeftRight, Gift, Landmark, Bell, Share2, MessageCircle, Network, Copy, Check, ExternalLink, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import DashboardLayout from '@/layouts/DashboardLayout';
import {
  getProcessingFeeSettings,
  updateProcessingFeeSettings,
} from '@/services/api';
import { toast } from 'sonner';

const Settings = () => {
  const queryClient = useQueryClient();
  const [percent, setPercent] = useState('');
  const [fixedNgn, setFixedNgn] = useState('');
  const [fixedUsd, setFixedUsd] = useState('');
  const [treasury, setTreasury] = useState('');
  const [heliusApiKey, setHeliusApiKey] = useState('');
  const [deliveryFeeJumiaNgn, setDeliveryFeeJumiaNgn] = useState('');
  const [deliveryFeeCrossmintUsd, setDeliveryFeeCrossmintUsd] = useState('');
  const [jupiterReferralAccount, setJupiterReferralAccount] = useState('');
  const [jupiterReferralFeeBps, setJupiterReferralFeeBps] = useState('');
  const [pajcashOnrampUsdcFee, setPajcashOnrampUsdcFee] = useState('');
  const [pajcashOfframpUsdcFee, setPajcashOfframpUsdcFee] = useState('');
  const [heyPointsEnabled, setHeyPointsEnabled] = useState(true);
  const [cashbackPercent, setCashbackPercent] = useState('');
  const [cashbackMinNgn, setCashbackMinNgn] = useState('');
  const [cashbackMaxPoints, setCashbackMaxPoints] = useState('');
  const [heyPointsTreasuryEnabled, setHeyPointsTreasuryEnabled] = useState(true);
  const [adminNotificationEmail, setAdminNotificationEmail] = useState('');
  const [emailTwitterUrl, setEmailTwitterUrl] = useState('');
  const [emailTelegramUrl, setEmailTelegramUrl] = useState('');
  const [emailCommunityUrl, setEmailCommunityUrl] = useState('');
  const [whatsappButtonDynamic, setWhatsappButtonDynamic] = useState(true);
  const [whatsappReplyEmailNotify, setWhatsappReplyEmailNotify] = useState(true);
  const [whatsappButtonMode, setWhatsappButtonMode] = useState<'redirect' | 'suffix'>('redirect');
  const [whatsappButtonUrlBase, setWhatsappButtonUrlBase] = useState('');
  const [saving, setSaving] = useState(false);
  const [savingRpc, setSavingRpc] = useState(false);
  const [savingHeyPoints, setSavingHeyPoints] = useState(false);
  const [savingNotifications, setSavingNotifications] = useState(false);
  const [savingEmailSocial, setSavingEmailSocial] = useState(false);
  const [savingWhatsapp, setSavingWhatsapp] = useState(false);
  const [copiedInvestorLink, setCopiedInvestorLink] = useState(false);
  const [investorViewToken, setInvestorViewToken] = useState('');
  const [savingInvestor, setSavingInvestor] = useState(false);
  const [mailMailer, setMailMailer] = useState('smtp');
  const [mailScheme, setMailScheme] = useState('');
  const [mailHost, setMailHost] = useState('');
  const [mailPort, setMailPort] = useState('');
  const [mailUsername, setMailUsername] = useState('');
  const [mailPassword, setMailPassword] = useState('');
  const [mailFromAddress, setMailFromAddress] = useState('');
  const [mailFromName, setMailFromName] = useState('');
  const [savingMail, setSavingMail] = useState(false);

  const { data: settings, isLoading } = useQuery({
    queryKey: ['processing-fee-settings'],
    queryFn: getProcessingFeeSettings,
  });

  const investorShareUrl = React.useMemo(() => {
    const token = investorViewToken.trim();
    if (!token || typeof window === 'undefined') return null;
    return `${window.location.origin}/overview/${token}`;
  }, [investorViewToken]);

  const generateInvestorToken = () => {
    const bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    const token = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    setInvestorViewToken(token);
  };

  const copyInvestorLink = async () => {
    if (!investorShareUrl) return;
    try {
      await navigator.clipboard.writeText(investorShareUrl);
      setCopiedInvestorLink(true);
      toast.success('Overview link copied');
      window.setTimeout(() => setCopiedInvestorLink(false), 2000);
    } catch {
      toast.error('Could not copy link');
    }
  };

  const handleSaveInvestor = async () => {
    const token = investorViewToken.trim();
    if (token && (token.length < 16 || !/^[A-Za-z0-9_-]+$/.test(token))) {
      toast.error('Token must be at least 16 characters (letters, numbers, _ or -)');
      return;
    }
    setSavingInvestor(true);
    const result = await updateProcessingFeeSettings({
      investor_view_token: token,
    });
    setSavingInvestor(false);
    if (result) {
      queryClient.setQueryData(['processing-fee-settings'], result);
      setInvestorViewToken(result.investor_view_token ?? token);
      void queryClient.invalidateQueries({ queryKey: ['investor-share-link'] });
    }
  };

  React.useEffect(() => {
    if (settings) {
      setPercent(settings.processing_fee_percent ?? '');
      setFixedNgn(settings.processing_fee_fixed_ngn ?? '');
      setFixedUsd(settings.processing_fee_fixed_usd ?? '');
      setTreasury(settings.treasury_wallet_address ?? '');
      setHeliusApiKey(settings.helius_api_key ?? '');
      setDeliveryFeeJumiaNgn(settings.delivery_fee_jumia_ngn ?? '');
      setDeliveryFeeCrossmintUsd(settings.delivery_fee_crossmint_usd ?? '');
      setJupiterReferralAccount(settings.jupiter_referral_account ?? '');
      setJupiterReferralFeeBps(settings.jupiter_referral_fee_bps ?? '');
      setPajcashOnrampUsdcFee(settings.pajcash_onramp_usdc_fee ?? '');
      setPajcashOfframpUsdcFee(settings.pajcash_offramp_usdc_fee ?? '');
      setHeyPointsEnabled((settings.hey_points_enabled ?? '1') === '1');
      setCashbackPercent(settings.airtime_cashback_percent ?? '');
      setCashbackMinNgn(settings.airtime_cashback_min_purchase_ngn ?? '');
      setCashbackMaxPoints(settings.airtime_cashback_max_points_per_txn ?? '');
      setHeyPointsTreasuryEnabled((settings.hey_points_treasury_enabled ?? '1') === '1');
      setAdminNotificationEmail(settings.admin_notification_email ?? '');
      setEmailTwitterUrl(settings.email_twitter_url ?? '');
      setEmailTelegramUrl(settings.email_telegram_url ?? '');
      setEmailCommunityUrl(settings.email_community_url ?? '');
      setWhatsappButtonDynamic((settings.whatsapp_button_dynamic ?? '1') === '1');
      setWhatsappReplyEmailNotify((settings.whatsapp_reply_email_notify ?? '1') === '1');
      setWhatsappButtonMode(
        settings.whatsapp_button_mode === 'suffix' ? 'suffix' : 'redirect'
      );
      setWhatsappButtonUrlBase(settings.whatsapp_button_url_base ?? '');
      setInvestorViewToken(settings.investor_view_token ?? '');
      setMailMailer(
        ['smtp', 'sendmail', 'log', 'array'].includes(settings.mail_mailer ?? '')
          ? settings.mail_mailer
          : 'smtp'
      );
      setMailScheme(
        ['', 'ssl', 'tls'].includes(settings.mail_scheme ?? '') ? settings.mail_scheme : ''
      );
      setMailHost(settings.mail_host ?? '');
      setMailPort(settings.mail_port ?? '');
      setMailUsername(settings.mail_username ?? '');
      setMailPassword(settings.mail_password ?? '');
      setMailFromAddress(settings.mail_from_address ?? '');
      setMailFromName(settings.mail_from_name ?? '');
    }
  }, [settings]);

  const handleSaveMail = async () => {
    setSavingMail(true);
    const result = await updateProcessingFeeSettings({
      mail_mailer: mailMailer,
      mail_scheme: mailScheme,
      mail_host: mailHost.trim(),
      mail_port: mailPort === '' ? undefined : Number(mailPort),
      mail_username: mailUsername.trim(),
      mail_password: mailPassword,
      mail_from_address: mailFromAddress.trim(),
      mail_from_name: mailFromName.trim(),
    });
    setSavingMail(false);
    if (result) {
      queryClient.setQueryData(['processing-fee-settings'], result);
    }
  };

  const handleSaveNotifications = async () => {
    setSavingNotifications(true);
    const result = await updateProcessingFeeSettings({
      admin_notification_email: adminNotificationEmail.trim(),
    });
    setSavingNotifications(false);
    if (result) {
      queryClient.setQueryData(['processing-fee-settings'], result);
    }
  };

  const handleSaveEmailSocial = async () => {
    setSavingEmailSocial(true);
    const result = await updateProcessingFeeSettings({
      email_twitter_url: emailTwitterUrl.trim(),
      email_telegram_url: emailTelegramUrl.trim(),
      email_community_url: emailCommunityUrl.trim(),
    });
    setSavingEmailSocial(false);
    if (result) {
      queryClient.setQueryData(['processing-fee-settings'], result);
    }
  };

  const handleSaveWhatsapp = async () => {
    setSavingWhatsapp(true);
    const result = await updateProcessingFeeSettings({
      whatsapp_button_dynamic: whatsappButtonDynamic ? '1' : '0',
      whatsapp_reply_email_notify: whatsappReplyEmailNotify ? '1' : '0',
      whatsapp_button_mode: whatsappButtonMode,
      whatsapp_button_url_base: whatsappButtonUrlBase.trim(),
    });
    setSavingWhatsapp(false);
    if (result) {
      queryClient.setQueryData(['processing-fee-settings'], result);
    }
  };

  const handleSaveRpc = async () => {
    setSavingRpc(true);
    const result = await updateProcessingFeeSettings({
      helius_api_key: heliusApiKey.trim(),
    });
    setSavingRpc(false);
    if (result) {
      queryClient.setQueryData(['processing-fee-settings'], result);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    const result = await updateProcessingFeeSettings({
      processing_fee_percent: percent === '' ? undefined : Number(percent),
      processing_fee_fixed_ngn: fixedNgn === '' ? undefined : Number(fixedNgn),
      processing_fee_fixed_usd: fixedUsd === '' ? undefined : Number(fixedUsd),
      treasury_wallet_address: treasury.trim() === '' ? undefined : treasury.trim(),
      delivery_fee_jumia_ngn: deliveryFeeJumiaNgn === '' ? undefined : Number(deliveryFeeJumiaNgn),
      delivery_fee_crossmint_usd: deliveryFeeCrossmintUsd === '' ? undefined : Number(deliveryFeeCrossmintUsd),
      jupiter_referral_account: jupiterReferralAccount.trim() === '' ? undefined : jupiterReferralAccount.trim(),
      jupiter_referral_fee_bps: jupiterReferralFeeBps === '' ? undefined : Number(jupiterReferralFeeBps),
      pajcash_onramp_usdc_fee: pajcashOnrampUsdcFee === '' ? undefined : Number(pajcashOnrampUsdcFee),
      pajcash_offramp_usdc_fee: pajcashOfframpUsdcFee === '' ? undefined : Number(pajcashOfframpUsdcFee),
    });
    setSaving(false);
    if (result) {
      queryClient.setQueryData(['processing-fee-settings'], result);
    }
  };

  const handleHeyPointsToggle = async (enabled: boolean) => {
    setHeyPointsEnabled(enabled);
    setSavingHeyPoints(true);
    const result = await updateProcessingFeeSettings({
      hey_points_enabled: enabled ? '1' : '0',
      airtime_cashback_enabled: enabled ? '1' : '0',
    });
    setSavingHeyPoints(false);
    if (result) {
      queryClient.setQueryData(['processing-fee-settings'], result);
    } else {
      setHeyPointsEnabled(!enabled);
    }
  };

  const handleHeyPointsTreasuryToggle = async (enabled: boolean) => {
    setHeyPointsTreasuryEnabled(enabled);
    setSavingHeyPoints(true);
    const result = await updateProcessingFeeSettings({
      hey_points_treasury_enabled: enabled ? '1' : '0',
    });
    setSavingHeyPoints(false);
    if (result) {
      queryClient.setQueryData(['processing-fee-settings'], result);
    } else {
      setHeyPointsTreasuryEnabled(!enabled);
    }
  };

  const handleSaveHeyPoints = async () => {
    setSavingHeyPoints(true);
    const result = await updateProcessingFeeSettings({
      hey_points_enabled: heyPointsEnabled ? '1' : '0',
      airtime_cashback_enabled: heyPointsEnabled ? '1' : '0',
      airtime_cashback_percent:
        cashbackPercent === '' ? undefined : Number(cashbackPercent),
      airtime_cashback_min_purchase_ngn:
        cashbackMinNgn === '' ? undefined : Number(cashbackMinNgn),
      airtime_cashback_max_points_per_txn:
        cashbackMaxPoints === '' ? undefined : Number(cashbackMaxPoints),
      hey_points_treasury_enabled: heyPointsTreasuryEnabled ? '1' : '0',
    });
    setSavingHeyPoints(false);
    if (result) {
      queryClient.setQueryData(['processing-fee-settings'], result);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
          <p className="text-muted-foreground">
            Configure processing fees and the single treasury wallet used for all fees and payments (Jumia USDC, Amazon, etc.)
          </p>
        </div>

        <Card className="bg-black/30 border-white/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Share2 className="h-5 w-5" />
              Shared operations overview
            </CardTitle>
            <CardDescription>
              Set a secret token here, then share the read-only URL. It shows TVP, fees, user growth, engagement, and anonymized recent transactions — no admin actions or personal data.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3 max-w-2xl">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : (
              <div className="space-y-4 max-w-2xl">
                <div className="space-y-2">
                  <Label htmlFor="investor-view-token">Access token</Label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Input
                      id="investor-view-token"
                      value={investorViewToken}
                      onChange={(e) => setInvestorViewToken(e.target.value)}
                      placeholder="Generate or paste a long secret token"
                      className="bg-white/5 border-white/10 font-mono text-xs sm:text-sm"
                    />
                    <Button type="button" variant="outline" onClick={generateInvestorToken} className="shrink-0">
                      Generate
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    At least 16 characters. Changing or regenerating the token immediately revokes old links.
                  </p>
                </div>

                {investorShareUrl && (
                  <div className="space-y-2">
                    <Label>Share URL</Label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <Input
                        readOnly
                        value={investorShareUrl}
                        className="bg-white/5 border-white/10 font-mono text-xs sm:text-sm"
                      />
                      <div className="flex gap-2 shrink-0">
                        <Button type="button" variant="secondary" onClick={() => void copyInvestorLink()}>
                          {copiedInvestorLink ? (
                            <Check className="mr-2 h-4 w-4" />
                          ) : (
                            <Copy className="mr-2 h-4 w-4" />
                          )}
                          {copiedInvestorLink ? 'Copied' : 'Copy'}
                        </Button>
                        <Button type="button" variant="outline" asChild>
                          <a href={investorShareUrl} target="_blank" rel="noreferrer">
                            <ExternalLink className="mr-2 h-4 w-4" />
                            Open
                          </a>
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                <Button onClick={() => void handleSaveInvestor()} disabled={savingInvestor} className="w-fit">
                  <Save className="mr-2 h-4 w-4" />
                  {savingInvestor ? 'Saving...' : 'Save overview token'}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-black/30 border-white/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Admin notifications
            </CardTitle>
            <CardDescription>
              Email address for alerts when new users register, transactions are recorded, or support messages arrive. Also shown in the dashboard notification bell.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-10 w-full max-w-md" />
            ) : (
              <div className="space-y-4 max-w-md">
                <div className="space-y-2">
                  <Label htmlFor="admin-notification-email">Notification email</Label>
                  <Input
                    id="admin-notification-email"
                    type="email"
                    placeholder="admin@example.com"
                    value={adminNotificationEmail}
                    onChange={(e) => setAdminNotificationEmail(e.target.value)}
                    className="bg-white/5 border-white/10"
                  />
                  <p className="text-xs text-muted-foreground">
                    Falls back to support inbox or bug report email if left empty.
                  </p>
                </div>
                <Button onClick={handleSaveNotifications} disabled={savingNotifications} className="w-fit">
                  <Save className="mr-2 h-4 w-4" />
                  {savingNotifications ? 'Saving...' : 'Save notification email'}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-black/30 border-white/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Mail server (SMTP)
            </CardTitle>
            <CardDescription>
              Outbound mail transport and the global &quot;from&quot; address used by all emails
              (welcome, verification codes, admin notifications, campaigns). Saved here overrides
              the server .env values. Leave a field empty to fall back to .env.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4 max-w-md">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : (
              <div className="grid gap-6 max-w-md">
                <div className="space-y-2">
                  <Label>Mailer</Label>
                  <Select
                    value={mailMailer}
                    onValueChange={(value) => setMailMailer(value)}
                  >
                    <SelectTrigger className="bg-white/5 border-white/10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="smtp">SMTP — external mail server</SelectItem>
                      <SelectItem value="log">Log — write emails to the log file</SelectItem>
                      <SelectItem value="sendmail">Sendmail — local server binary</SelectItem>
                      <SelectItem value="array">Array — discard (testing only)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Encryption</Label>
                  <Select
                    value={mailScheme}
                    onValueChange={(value) => setMailScheme(value)}
                  >
                    <SelectTrigger className="bg-white/5 border-white/10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">None</SelectItem>
                      <SelectItem value="ssl">SSL — typically port 465</SelectItem>
                      <SelectItem value="tls">TLS (STARTTLS) — typically port 587</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="mail-host">SMTP host</Label>
                  <Input
                    id="mail-host"
                    type="text"
                    placeholder="mail.example.com"
                    value={mailHost}
                    onChange={(e) => setMailHost(e.target.value)}
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="mail-port">SMTP port</Label>
                  <Input
                    id="mail-port"
                    type="number"
                    min={1}
                    max={65535}
                    step={1}
                    placeholder="465"
                    value={mailPort}
                    onChange={(e) => setMailPort(e.target.value)}
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="mail-username">SMTP username</Label>
                  <Input
                    id="mail-username"
                    type="text"
                    autoComplete="off"
                    placeholder="noreply@example.com"
                    value={mailUsername}
                    onChange={(e) => setMailUsername(e.target.value)}
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="mail-password">SMTP password</Label>
                  <Input
                    id="mail-password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="SMTP password"
                    value={mailPassword}
                    onChange={(e) => setMailPassword(e.target.value)}
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="mail-from-address">From address</Label>
                  <Input
                    id="mail-from-address"
                    type="email"
                    placeholder="noreply@example.com"
                    value={mailFromAddress}
                    onChange={(e) => setMailFromAddress(e.target.value)}
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="mail-from-name">From name</Label>
                  <Input
                    id="mail-from-name"
                    type="text"
                    placeholder="Hey Solana"
                    value={mailFromName}
                    onChange={(e) => setMailFromName(e.target.value)}
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <Button onClick={handleSaveMail} disabled={savingMail} className="w-fit">
                  <Save className="mr-2 h-4 w-4" />
                  {savingMail ? 'Saving...' : 'Save mail settings'}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-black/30 border-white/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageCircle className="h-5 w-5" />
              WhatsApp messaging
            </CardTitle>
            <CardDescription>
              Controls campaign button parameters and email alerts for inbound replies. Overrides
              .env when saved here.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4 max-w-md">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : (
              <div className="grid gap-6 max-w-lg">
                <div className="flex items-center justify-between gap-4 rounded-lg border border-white/10 bg-white/5 px-4 py-3">
                  <div className="space-y-1">
                    <Label htmlFor="wa-button-dynamic">Dynamic URL button parameter</Label>
                    <p className="text-xs text-muted-foreground">
                      Required when the Meta template URL button includes {"{{1}}"}.
                    </p>
                  </div>
                  <Switch
                    id="wa-button-dynamic"
                    checked={whatsappButtonDynamic}
                    onCheckedChange={setWhatsappButtonDynamic}
                  />
                </div>
                <div className="flex items-center justify-between gap-4 rounded-lg border border-white/10 bg-white/5 px-4 py-3">
                  <div className="space-y-1">
                    <Label htmlFor="wa-reply-email">Email on WhatsApp reply</Label>
                    <p className="text-xs text-muted-foreground">
                      Sends to the admin notification email when someone replies.
                    </p>
                  </div>
                  <Switch
                    id="wa-reply-email"
                    checked={whatsappReplyEmailNotify}
                    onCheckedChange={setWhatsappReplyEmailNotify}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Button mode</Label>
                  <Select
                    value={whatsappButtonMode}
                    onValueChange={(value) =>
                      setWhatsappButtonMode(value === 'suffix' ? 'suffix' : 'redirect')
                    }
                  >
                    <SelectTrigger className="bg-white/5 border-white/10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="redirect">
                        Redirect — /api/whatsapp/r/{"{{campaign_key}}"}
                      </SelectItem>
                      <SelectItem value="suffix">
                        Suffix — append onto Meta button base URL
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="wa-button-base">Button URL base</Label>
                  <Input
                    id="wa-button-base"
                    type="url"
                    placeholder="https://api.example.com/api/whatsapp/r/"
                    value={whatsappButtonUrlBase}
                    onChange={(e) => setWhatsappButtonUrlBase(e.target.value)}
                    className="bg-white/5 border-white/10"
                  />
                  <p className="text-xs text-muted-foreground">
                    Must match the Meta template URL before {"{{1}}"}. Use your public API host.
                  </p>
                </div>
                <Button onClick={handleSaveWhatsapp} disabled={savingWhatsapp} className="w-fit">
                  <Save className="mr-2 h-4 w-4" />
                  {savingWhatsapp ? 'Saving...' : 'Save WhatsApp settings'}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-black/30 border-white/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Share2 className="h-5 w-5" />
              Email & community links
            </CardTitle>
            <CardDescription>
              Social and community URLs shown in welcome emails and other user-facing messages.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4 max-w-md">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : (
              <div className="space-y-4 max-w-md">
                <div className="space-y-2">
                  <Label htmlFor="email-twitter-url">Twitter / X URL</Label>
                  <Input
                    id="email-twitter-url"
                    type="url"
                    placeholder="https://x.com/useOrova"
                    value={emailTwitterUrl}
                    onChange={(e) => setEmailTwitterUrl(e.target.value)}
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email-telegram-url">Telegram URL</Label>
                  <Input
                    id="email-telegram-url"
                    type="url"
                    placeholder="https://t.me/..."
                    value={emailTelegramUrl}
                    onChange={(e) => setEmailTelegramUrl(e.target.value)}
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email-community-url">Community URL</Label>
                  <Input
                    id="email-community-url"
                    type="url"
                    placeholder="https://discord.com/invite/..."
                    value={emailCommunityUrl}
                    onChange={(e) => setEmailCommunityUrl(e.target.value)}
                    className="bg-white/5 border-white/10"
                  />
                  <p className="text-xs text-muted-foreground">
                    Used for the &quot;Join the Community&quot; button in welcome emails.
                  </p>
                </div>
                <Button onClick={handleSaveEmailSocial} disabled={savingEmailSocial} className="w-fit">
                  <Save className="mr-2 h-4 w-4" />
                  {savingEmailSocial ? 'Saving...' : 'Save email links'}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-black/30 border-white/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Gift className="h-5 w-5" />
              Hey Points cashback
            </CardTitle>
            <CardDescription>
              Reward users with Hey Points on airtime and data purchases. Points can be redeemed for airtime or gas fees in the wallet app. Turn off to disable earning and redemption app-wide.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-10 w-full max-w-md" />
              </div>
            ) : (
              <div className="grid gap-6 max-w-md">
                <div className="flex items-center justify-between gap-4 rounded-lg border border-white/10 bg-white/5 px-4 py-3">
                  <div className="space-y-1">
                    <Label htmlFor="hey-points-enabled">Enable Hey Points</Label>
                    <p className="text-xs text-muted-foreground">
                      {heyPointsEnabled
                        ? 'Users earn and redeem points on airtime & data.'
                        : 'Cashback is off — wallet hides points features.'}
                    </p>
                  </div>
                  <Switch
                    id="hey-points-enabled"
                    checked={heyPointsEnabled}
                    disabled={savingHeyPoints}
                    onCheckedChange={handleHeyPointsToggle}
                  />
                </div>

                {heyPointsEnabled && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="cashback-percent">Cashback percent (%)</Label>
                      <Input
                        id="cashback-percent"
                        type="number"
                        min={0}
                        max={100}
                        step={0.1}
                        placeholder="10"
                        value={cashbackPercent}
                        onChange={(e) => setCashbackPercent(e.target.value)}
                        className="bg-white/5 border-white/10"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="cashback-min">Minimum purchase (NGN) to earn</Label>
                      <Input
                        id="cashback-min"
                        type="number"
                        min={0}
                        step={1}
                        placeholder="50"
                        value={cashbackMinNgn}
                        onChange={(e) => setCashbackMinNgn(e.target.value)}
                        className="bg-white/5 border-white/10"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="cashback-max">Max points earned per purchase</Label>
                      <Input
                        id="cashback-max"
                        type="number"
                        min={0}
                        step={1}
                        placeholder="500"
                        value={cashbackMaxPoints}
                        onChange={(e) => setCashbackMaxPoints(e.target.value)}
                        className="bg-white/5 border-white/10"
                      />
                    </div>

                    <div className="flex items-center justify-between gap-4 rounded-lg border border-white/10 bg-white/5 px-4 py-3">
                      <div className="space-y-1">
                        <Label htmlFor="hey-points-treasury">Treasury airtime checkout</Label>
                        <p className="text-xs text-muted-foreground">
                          {heyPointsTreasuryEnabled
                            ? 'Points cover full face-value airtime. Backend signs Airbills txs with the treasury wallet (requires TREASURY_SECRET_KEY on server).'
                            : 'Off — points only reduce the NGN sent to Airbills (user gets less airtime).'}
                        </p>
                      </div>
                      <Switch
                        id="hey-points-treasury"
                        checked={heyPointsTreasuryEnabled}
                        disabled={savingHeyPoints}
                        onCheckedChange={handleHeyPointsTreasuryToggle}
                      />
                    </div>

                    <Button
                      onClick={handleSaveHeyPoints}
                      disabled={savingHeyPoints}
                      className="w-fit"
                    >
                      <Save className="mr-2 h-4 w-4" />
                      {savingHeyPoints ? 'Saving...' : 'Save Hey Points settings'}
                    </Button>
                  </>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-black/30 border-white/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Network className="h-5 w-5" />
              Solana RPC (Helius)
            </CardTitle>
            <CardDescription>
              API key used by the wallet for Solana RPC, balances, token metadata, and transaction history.
              The wallet reads this from the public settings API (falls back to its build-time env key if unset).
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-10 w-full max-w-md" />
            ) : (
              <div className="grid gap-4 max-w-md">
                <div className="space-y-2">
                  <Label htmlFor="helius-api-key">Helius API key</Label>
                  <Input
                    id="helius-api-key"
                    type="password"
                    autoComplete="off"
                    placeholder="Your Helius API key"
                    value={heliusApiKey}
                    onChange={(e) => setHeliusApiKey(e.target.value)}
                    className="bg-white/5 border-white/10 font-mono text-sm"
                  />
                  <p className="text-xs text-muted-foreground">
                    From the Helius dashboard. Leave empty to clear and fall back to the wallet env key.
                  </p>
                </div>
                <Button onClick={handleSaveRpc} disabled={savingRpc} className="w-fit">
                  <Save className="mr-2 h-4 w-4" />
                  {savingRpc ? 'Saving...' : 'Save RPC settings'}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-black/30 border-white/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Wallet className="h-5 w-5" />
              Treasury wallet
            </CardTitle>
            <CardDescription>
              Solana wallet address that receives fee and payment flows (USDC for Jumia orders, etc.). For Hey Points airtime checkout, set TREASURY_SECRET_KEY in server env to the base58 secret for this address.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-10 w-full max-w-md" />
            ) : (
              <div className="grid gap-4 max-w-md">
                <div className="space-y-2">
                  <Label htmlFor="treasury">Treasury wallet address</Label>
                  <Input
                    id="treasury"
                    type="text"
                    placeholder="e.g. 13dqNw1su2UTYPVvqP6ahV8oHtghvoe2k2czkrx9uWJZ"
                    value={treasury}
                    onChange={(e) => setTreasury(e.target.value)}
                    className="bg-white/5 border-white/10 font-mono text-sm"
                  />
                </div>
                <Button onClick={handleSave} disabled={saving} className="w-fit">
                  <Save className="mr-2 h-4 w-4" />
                  {saving ? 'Saving...' : 'Save all settings'}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-black/30 border-white/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Truck className="h-5 w-5" />
              Delivery fee
            </CardTitle>
            <CardDescription>
              Fixed delivery fee shown and charged per order. Separate for Jumia (NGN) and Amazon (USD). Shown to the user as part of the total item price and in the purchase summary.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : (
              <div className="grid gap-6 max-w-md">
                <div className="space-y-2">
                  <Label htmlFor="delivery-jumia">Delivery fee (NGN) – Jumia</Label>
                  <Input
                    id="delivery-jumia"
                    type="number"
                    min={0}
                    step={1}
                    placeholder="0"
                    value={deliveryFeeJumiaNgn}
                    onChange={(e) => setDeliveryFeeJumiaNgn(e.target.value)}
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="delivery-crossmint">Delivery fee (USD) – Amazon</Label>
                  <Input
                    id="delivery-crossmint"
                    type="number"
                    min={0}
                    step={0.01}
                    placeholder="0"
                    value={deliveryFeeCrossmintUsd}
                    onChange={(e) => setDeliveryFeeCrossmintUsd(e.target.value)}
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <Button onClick={handleSave} disabled={saving} className="w-fit">
                  <Save className="mr-2 h-4 w-4" />
                  {saving ? 'Saving...' : 'Save all settings'}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-black/30 border-white/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ArrowLeftRight className="h-5 w-5" />
              Swap fee (Jupiter)
            </CardTitle>
            <CardDescription>
              Hey Solana fee on in-app token swaps via Jupiter Referral Program. Set your Jupiter referral account pubkey and fee in basis points (50–255 = 0.5%–2.55%). Use 0 to disable. The wallet app reads these values from the public settings API.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : (
              <div className="grid gap-6 max-w-md">
                <div className="space-y-2">
                  <Label htmlFor="jupiter-referral-account">Jupiter referral account</Label>
                  <Input
                    id="jupiter-referral-account"
                    type="text"
                    placeholder="Referral account pubkey from referral.jup.ag"
                    value={jupiterReferralAccount}
                    onChange={(e) => setJupiterReferralAccount(e.target.value)}
                    className="bg-white/5 border-white/10 font-mono text-sm"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="jupiter-referral-fee-bps">Swap fee (basis points)</Label>
                  <Input
                    id="jupiter-referral-fee-bps"
                    type="number"
                    min={0}
                    max={255}
                    step={1}
                    placeholder="50"
                    value={jupiterReferralFeeBps}
                    onChange={(e) => setJupiterReferralFeeBps(e.target.value)}
                    className="bg-white/5 border-white/10"
                  />
                  <p className="text-xs text-muted-foreground">
                    50 bps = 0.5%. Jupiter minimum when enabled is 50 bps. Set to 0 to turn off integrator fee.
                  </p>
                </div>
                <Button onClick={handleSave} disabled={saving} className="w-fit">
                  <Save className="mr-2 h-4 w-4" />
                  {saving ? 'Saving...' : 'Save all settings'}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-black/30 border-white/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Landmark className="h-5 w-5" />
              PajCash onramp / offramp fee
            </CardTitle>
            <CardDescription>
              Hey Solana integrator fee on PajCash fiat ramps, denominated in USDC. The wallet sends this as{' '}
              <code className="text-xs">businessUSDCFee</code> when creating onramp and offramp orders. Set to 0 to
              disable. Users see the fee in the wallet before confirming.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : (
              <div className="grid gap-6 max-w-md">
                <div className="space-y-2">
                  <Label htmlFor="pajcash-onramp-fee">Onramp fee (USDC)</Label>
                  <Input
                    id="pajcash-onramp-fee"
                    type="number"
                    min={0}
                    step={0.01}
                    placeholder="0"
                    value={pajcashOnrampUsdcFee}
                    onChange={(e) => setPajcashOnrampUsdcFee(e.target.value)}
                    className="bg-white/5 border-white/10"
                  />
                  <p className="text-xs text-muted-foreground">
                    Applied when users buy crypto with NGN via PajCash.
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pajcash-offramp-fee">Offramp fee (USDC)</Label>
                  <Input
                    id="pajcash-offramp-fee"
                    type="number"
                    min={0}
                    step={0.01}
                    placeholder="0"
                    value={pajcashOfframpUsdcFee}
                    onChange={(e) => setPajcashOfframpUsdcFee(e.target.value)}
                    className="bg-white/5 border-white/10"
                  />
                  <p className="text-xs text-muted-foreground">
                    Applied when users sell crypto for NGN via PajCash.
                  </p>
                </div>
                <Button onClick={handleSave} disabled={saving} className="w-fit">
                  <Save className="mr-2 h-4 w-4" />
                  {saving ? 'Saving...' : 'Save all settings'}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-black/30 border-white/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Percent className="h-5 w-5" />
              Processing fee
            </CardTitle>
            <CardDescription>
              These values are applied when deducting from user accounts. Use fixed NGN for Jumia orders, fixed USD for Amazon. Percent applies to the order total.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : (
              <div className="grid gap-6 max-w-md">
                <div className="space-y-2">
                  <Label htmlFor="fee-percent">Fee percent (%)</Label>
                  <Input
                    id="fee-percent"
                    type="number"
                    min={0}
                    max={100}
                    step={0.1}
                    placeholder="0"
                    value={percent}
                    onChange={(e) => setPercent(e.target.value)}
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="fee-ngn">Fixed fee (NGN) – e.g. Jumia</Label>
                  <Input
                    id="fee-ngn"
                    type="number"
                    min={0}
                    step={1}
                    placeholder="0"
                    value={fixedNgn}
                    onChange={(e) => setFixedNgn(e.target.value)}
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="fee-usd">Fixed fee (USD) – e.g. Amazon</Label>
                  <Input
                    id="fee-usd"
                    type="number"
                    min={0}
                    step={0.01}
                    placeholder="0"
                    value={fixedUsd}
                    onChange={(e) => setFixedUsd(e.target.value)}
                    className="bg-white/5 border-white/10"
                  />
                </div>
                <Button onClick={handleSave} disabled={saving} className="w-fit">
                  <Save className="mr-2 h-4 w-4" />
                  {saving ? 'Saving...' : 'Save all settings'}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Settings;
