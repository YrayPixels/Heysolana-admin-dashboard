import React, { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Landmark, RefreshCw, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import DashboardLayout from "@/layouts/DashboardLayout";
import {
  fetchPajCashWebhookSettings,
  testPajCashWebhook,
  updatePajCashWebhookSettings,
  type PajCashWebhookSettings,
} from "@/services/api";

function isPrivateWebhookUrl(value: string): boolean {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    return (
      url.protocol !== "https:" ||
      host === "localhost" ||
      host.endsWith(".local") ||
      host.startsWith("127.") ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    );
  } catch {
    return true;
  }
}

const PajCashSettings = () => {
  const queryClient = useQueryClient();
  const [webhookUrl, setWebhookUrl] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [applyToPaj, setApplyToPaj] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<string | null>(null);

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ["pajcash-webhooks"],
    queryFn: fetchPajCashWebhookSettings,
  });

  useEffect(() => {
    if (!data) return;
    setWebhookUrl(data.webhook_url || data.suggested_webhook_url || "");
  }, [data]);

  const save = async () => {
    if (!webhookUrl.trim()) {
      toast.error("Webhook URL is required");
      return;
    }
    setSaving(true);
    const result = await updatePajCashWebhookSettings({
      webhook_url: webhookUrl.trim(),
      webhook_secret: webhookSecret.trim() || undefined,
      apply_to_paj: applyToPaj,
    });
    setSaving(false);
    if (result) {
      setWebhookSecret("");
      queryClient.setQueryData(["pajcash-webhooks"], result);
    }
  };

  const runTest = async (type: "KYC" | "RAMP" | "PAYMENT") => {
    setTesting(type);
    setTestResult(null);
    const result = await testPajCashWebhook(type);
    setTesting(null);
    if (!result) return;
    const summary = result.delivered
      ? `${type} delivered to ${result.url || "the configured URL"}`
      : `${type} failed: ${result.error || "not delivered"}`;
    setTestResult(summary);
    if (result.delivered) toast.success(summary);
    else toast.error(summary);
  };

  const settings = data as PajCashWebhookSettings | null;
  const showPrivateWarning = webhookUrl.trim() !== "" && isPrivateWebhookUrl(webhookUrl.trim());

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">PajCash</h1>
            <p className="text-muted-foreground">
              Point this Paj key at the backend and store the webhook signing secret.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={`mr-2 h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>

        <Card className="bg-black/30 border-white/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Landmark className="h-5 w-5" />
              Webhooks
            </CardTitle>
            <CardDescription>
              KYC, ramp, and payment events all land on one backend URL. Saving can also
              pull the signing secret from Paj so it never has to live in the app.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5 max-w-2xl">
            {isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  <Label htmlFor="paj-webhook-url">Public webhook URL</Label>
                  <Input
                    id="paj-webhook-url"
                    value={webhookUrl}
                    onChange={(e) => setWebhookUrl(e.target.value)}
                    placeholder={settings?.suggested_webhook_url || "https://api.example.com/api/pajcash/webhook"}
                    className="bg-white/5 border-white/10 font-mono text-xs sm:text-sm"
                  />
                  <p className="text-xs text-muted-foreground">
                    Paj must be able to reach this URL. Use HTTPS, not a LAN address.
                    For local testing, paste an ngrok URL that forwards to this backend.
                  </p>
                  {showPrivateWarning ? (
                    <p className="text-xs text-amber-400">
                      This URL is not a public HTTPS address. Paj will not be able to deliver webhooks to it.
                    </p>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="paj-webhook-secret">Signing secret</Label>
                  <Input
                    id="paj-webhook-secret"
                    type="password"
                    value={webhookSecret}
                    onChange={(e) => setWebhookSecret(e.target.value)}
                    placeholder={
                      settings?.secret_configured
                        ? `Stored ${settings.secret_hint || ""}`.trim()
                        : "Leave blank to store the secret Paj returns"
                    }
                    className="bg-white/5 border-white/10 font-mono text-xs sm:text-sm"
                  />
                  <p className="text-xs text-muted-foreground">
                    {settings?.secret_configured
                      ? "A signing secret is already stored on the server."
                      : "No signing secret is stored yet. Sync with Paj or paste the key’s webhook secret."}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4 rounded-lg border border-white/10 px-3 py-3">
                  <div>
                    <p className="text-sm font-medium">Update the Paj key</p>
                    <p className="text-xs text-muted-foreground">
                      Set KYC, ramp, and payment webhook URLs on the API key.
                    </p>
                  </div>
                  <Switch checked={applyToPaj} onCheckedChange={setApplyToPaj} />
                </div>

                {settings?.kyc_callback_url ? (
                  <p className="text-xs text-muted-foreground">
                    Hosted KYC returns to {settings.kyc_callback_url}, then back into the app
                  </p>
                ) : null}

                <Button onClick={() => void save()} disabled={saving}>
                  {saving ? "Saving..." : "Save webhook settings"}
                </Button>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="bg-black/30 border-white/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5" />
              Test delivery
            </CardTitle>
            <CardDescription>
              Ask Paj to post a signed sample to the URLs currently on the key.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {(["KYC", "RAMP", "PAYMENT"] as const).map((type) => (
                <Button
                  key={type}
                  variant="outline"
                  disabled={testing !== null}
                  onClick={() => void runTest(type)}
                >
                  {testing === type ? `Testing ${type}...` : `Test ${type}`}
                </Button>
              ))}
            </div>
            {testResult ? (
              <p className="text-sm text-muted-foreground">{testResult}</p>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default PajCashSettings;
