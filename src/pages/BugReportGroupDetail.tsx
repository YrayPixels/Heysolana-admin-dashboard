import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Trash2,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import DashboardLayout from '@/layouts/DashboardLayout';
import {
  BugReport,
  BugReportSeverity,
  BugReportStatus,
  deleteBugReport,
  deleteBugReportGroup,
  getBugReportGroup,
  updateBugReportGroupStatus,
  updateBugReportStatus,
} from '@/services/api';

function formatDate(iso: string | undefined | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function severityVariant(severity: BugReportSeverity): 'destructive' | 'default' | 'secondary' {
  switch (severity) {
    case 'critical':
      return 'destructive';
    case 'warning':
      return 'default';
    default:
      return 'secondary';
  }
}

function statusVariant(status: BugReportStatus): 'destructive' | 'default' | 'secondary' | 'outline' {
  switch (status) {
    case 'new':
      return 'destructive';
    case 'pending':
      return 'default';
    case 'fixed':
      return 'secondary';
    default:
      return 'outline';
  }
}

function customerLabel(report: BugReport) {
  if (report.user?.name || report.user?.email) {
    return report.user.name || report.user.email;
  }
  if (report.wallet_address) {
    return `${report.wallet_address.slice(0, 4)}…${report.wallet_address.slice(-4)}`;
  }
  return 'Unknown customer';
}

const OccurrenceDetails = ({
  report,
  onChanged,
}: {
  report: BugReport;
  onChanged: () => void;
}) => {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  const handleStatus = async (status: BugReportStatus) => {
    setBusy(true);
    const result = await updateBugReportStatus(report.id, status);
    setBusy(false);
    if (result?.success) onChanged();
  };

  const handleDelete = async () => {
    setBusy(true);
    const ok = await deleteBugReport(report.id);
    setBusy(false);
    if (ok) onChanged();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {report.status !== 'pending' && (
          <Button variant="outline" size="sm" onClick={() => handleStatus('pending')} disabled={busy}>
            <Clock className="mr-2 h-4 w-4" />
            Mark pending
          </Button>
        )}
        {report.status !== 'fixed' && (
          <Button size="sm" onClick={() => handleStatus('fixed')} disabled={busy}>
            <CheckCircle2 className="mr-2 h-4 w-4" />
            Mark fixed
          </Button>
        )}
        {report.status === 'fixed' && (
          <Button variant="outline" size="sm" onClick={() => handleStatus('pending')} disabled={busy}>
            Reopen as pending
          </Button>
        )}
        <Button variant="outline" size="sm" onClick={() => navigate(`/bug-reports/${report.id}`)}>
          Open full page
        </Button>
        <Button variant="destructive" size="sm" onClick={handleDelete} disabled={busy}>
          <Trash2 className="mr-2 h-4 w-4" />
          Delete
        </Button>
      </div>

      {report.summary && (
        <div>
          <p className="text-xs text-muted-foreground mb-1">Summary</p>
          <p className="text-sm whitespace-pre-wrap">{report.summary}</p>
        </div>
      )}

      {report.details && (
        <div>
          <p className="text-xs text-muted-foreground mb-1">Details</p>
          <pre className="text-sm whitespace-pre-wrap font-mono bg-muted/50 rounded-md p-4 overflow-x-auto">
            {report.details}
          </pre>
        </div>
      )}

      {report.stack_trace && (
        <div>
          <p className="text-xs text-muted-foreground mb-1">Stack trace</p>
          <pre className="text-xs whitespace-pre-wrap font-mono bg-muted/50 rounded-md p-4 overflow-x-auto max-h-96">
            {report.stack_trace}
          </pre>
        </div>
      )}

      {report.metadata && Object.keys(report.metadata).length > 0 && (
        <div>
          <p className="text-xs text-muted-foreground mb-1">Metadata</p>
          <pre className="text-xs whitespace-pre-wrap font-mono bg-muted/50 rounded-md p-4 overflow-x-auto">
            {JSON.stringify(report.metadata, null, 2)}
          </pre>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 text-sm">
        <div>
          <p className="text-muted-foreground">Customer</p>
          <p>{customerLabel(report)}</p>
          {report.user?.email && (
            <p className="text-xs text-muted-foreground">{report.user.email}</p>
          )}
        </div>
        {report.wallet_address && (
          <div>
            <p className="text-muted-foreground">Wallet</p>
            <p className="font-mono text-xs break-all">{report.wallet_address}</p>
          </div>
        )}
        {report.platform && (
          <div>
            <p className="text-muted-foreground">Platform</p>
            <p className="capitalize">{report.platform}</p>
          </div>
        )}
        {report.app_version && (
          <div>
            <p className="text-muted-foreground">App version</p>
            <p>{report.app_version}</p>
          </div>
        )}
        {report.device_info && (
          <div>
            <p className="text-muted-foreground">Device</p>
            <p>{report.device_info}</p>
          </div>
        )}
        <div>
          <p className="text-muted-foreground">Reported</p>
          <p>{formatDate(report.created_at)}</p>
        </div>
      </div>
    </div>
  );
};

const BugReportGroupDetail = () => {
  const { fingerprint } = useParams<{ fingerprint: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [isUpdating, setIsUpdating] = useState(false);
  const [showDelete, setShowDelete] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['bug-report-group', fingerprint, page],
    queryFn: () => getBugReportGroup(fingerprint!, page, 20),
    enabled: Boolean(fingerprint),
  });

  const group = data?.data;
  const occurrences = group?.occurrences ?? [];
  const meta = data?.meta;

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['bug-report-group', fingerprint] });
    queryClient.invalidateQueries({ queryKey: ['bug-reports'] });
    queryClient.invalidateQueries({ queryKey: ['bug-report-stats'] });
  };

  const handleStatus = async (status: BugReportStatus) => {
    if (!fingerprint) return;
    setIsUpdating(true);
    const result = await updateBugReportGroupStatus(fingerprint, status);
    setIsUpdating(false);
    if (result?.success) refresh();
  };

  const handleDelete = async () => {
    if (!fingerprint) return;
    setIsUpdating(true);
    const ok = await deleteBugReportGroup(fingerprint);
    setIsUpdating(false);
    if (ok) {
      queryClient.invalidateQueries({ queryKey: ['bug-reports'] });
      queryClient.invalidateQueries({ queryKey: ['bug-report-stats'] });
      navigate('/bug-reports');
    }
  };

  if (!fingerprint) {
    return (
      <DashboardLayout>
        <div className="p-6">
          <p className="text-muted-foreground">Invalid bug group</p>
          <Button variant="link" onClick={() => navigate('/bug-reports')} className="mt-2">
            Back to pipeline
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate('/bug-reports')}
              aria-label="Back to pipeline"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              {isLoading ? (
                <Skeleton className="h-8 w-64" />
              ) : (
                <>
                  <h1 className="text-2xl font-bold tracking-tight">{group?.title ?? 'Bug group'}</h1>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Badge variant={severityVariant(group?.severity ?? 'info')}>
                      {group?.severity}
                    </Badge>
                    <Badge variant={statusVariant(group?.status ?? 'new')}>
                      {group?.status}
                    </Badge>
                    {group?.type && (
                      <Badge variant="outline" className="capitalize">
                        {group.type}
                      </Badge>
                    )}
                    {group?.source && <Badge variant="outline">{group.source}</Badge>}
                  </div>
                </>
              )}
            </div>
          </div>

          {!isLoading && group && (
            <div className="flex flex-wrap gap-2">
              {group.status !== 'pending' && (
                <Button
                  variant="outline"
                  onClick={() => handleStatus('pending')}
                  disabled={isUpdating}
                >
                  <Clock className="mr-2 h-4 w-4" />
                  Mark all pending
                </Button>
              )}
              {group.status !== 'fixed' && (
                <Button onClick={() => handleStatus('fixed')} disabled={isUpdating}>
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  Mark all fixed
                </Button>
              )}
              {group.status === 'fixed' && (
                <Button
                  variant="outline"
                  onClick={() => handleStatus('pending')}
                  disabled={isUpdating}
                >
                  Reopen all as pending
                </Button>
              )}
              <Button
                variant="destructive"
                onClick={() => setShowDelete(true)}
                disabled={isUpdating}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete group
              </Button>
            </div>
          )}
        </div>

        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-48 w-full" />
          </div>
        ) : group ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Times it happened</CardDescription>
                  <CardTitle className="text-2xl">{group.occurrence_count}</CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription className="flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" />
                    Customers affected
                  </CardDescription>
                  <CardTitle className="text-2xl">{group.customers_affected}</CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>First seen</CardDescription>
                  <CardTitle className="text-base font-medium">{formatDate(group.first_seen_at)}</CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardDescription>Last seen</CardDescription>
                  <CardTitle className="text-base font-medium">{formatDate(group.last_seen_at)}</CardTitle>
                </CardHeader>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Every time this bug happened</CardTitle>
                <CardDescription>
                  Expand an occurrence to see the customer, device, stack trace, and triage that report.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {occurrences.length === 0 ? (
                  <p className="text-muted-foreground">No occurrences found</p>
                ) : (
                  <Accordion type="multiple" className="w-full">
                    {occurrences.map((report) => (
                      <AccordionItem key={report.id} value={`report-${report.id}`}>
                        <AccordionTrigger className="hover:no-underline">
                          <div className="flex flex-1 flex-col gap-1 pr-4 text-left sm:flex-row sm:items-center sm:justify-between">
                            <div>
                              <p className="font-medium">#{report.id} · {customerLabel(report)}</p>
                              <p className="text-xs text-muted-foreground font-normal">
                                {formatDate(report.created_at)}
                                {report.platform ? ` · ${report.platform}` : ''}
                                {report.app_version ? ` · ${report.app_version}` : ''}
                              </p>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <Badge variant={severityVariant(report.severity)}>{report.severity}</Badge>
                              <Badge variant={statusVariant(report.status)}>{report.status}</Badge>
                            </div>
                          </div>
                        </AccordionTrigger>
                        <AccordionContent>
                          <OccurrenceDetails report={report} onChanged={refresh} />
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                )}

                {meta && meta.last_page > 1 && (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mt-4">
                    <p className="text-sm text-muted-foreground">
                      Page {meta.current_page} of {meta.last_page} ({meta.total} occurrences)
                    </p>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={page <= 1}
                        onClick={() => setPage((p) => p - 1)}
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={page >= meta.last_page}
                        onClick={() => setPage((p) => p + 1)}
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        ) : (
          <p className="text-muted-foreground">Bug group not found</p>
        )}
      </div>

      <AlertDialog open={showDelete} onOpenChange={setShowDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this bug group?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes every occurrence of this bug from the pipeline.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={handleDelete}
              disabled={isUpdating}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
};

export default BugReportGroupDetail;
