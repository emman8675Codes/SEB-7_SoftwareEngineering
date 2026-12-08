import { useId, useMemo, useState } from 'react';
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  ClipboardList,
  Copy,
  Expand,
  Filter,
  Map as MapIcon,
  MapPin,
  Save,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { AccessGateCard } from '@/components/auth/AccessGateCard';
import CabuyaoMap from '@/components/map/CabuyaoMap';
import {
  AuthenticityBadge,
  CategoryBadge,
  StatusBadge,
  VerificationBadge,
} from '@/components/shared/StatusBadges';
import {
  ALL_STATUSES,
  ALLOWED_PROGRESSION,
  AUTHENTICITY_FLAGS,
  CONCERN_CATEGORIES,
  PERSONNEL_ROSTER,
  validateStatusTransition,
} from '@/data/cabuyaoData';
import { formatDateShort, formatDateTime } from '@/services/localStoreService';
import type {
  AuthenticityFlag,
  ConcernRecord,
  UserAccount,
  VerificationStatus,
  WorkflowStatus,
} from '@/types/domain';

interface AdminDashboardViewProps {
  currentUser: UserAccount | null;
  concerns: ConcernRecord[];
  users: UserAccount[];
  onOpenAuth: (mode: 'login' | 'register') => void;
  onQuickDemoLogin: (userId: string) => void;
  onCheckAuthenticity: (
    concernId: string,
    flag: Exclude<AuthenticityFlag, 'Pending Review'>,
    remarksText: string
  ) => void;
  onUpdateConcernStatus: (
    concernId: string,
    payload: {
      nextStatus: WorkflowStatus;
      assignedPersonnel: string;
      remarks: string;
    }
  ) => void;
  onSavePersonnelRemarks: (
    concernId: string,
    payload: { assignedPersonnel: string; remarks: string }
  ) => void;
  onVerifyResident: (userId: string, nextStatus: VerificationStatus) => void;
}

export function AdminDashboardView({
  currentUser,
  concerns,
  users,
  onOpenAuth,
  onQuickDemoLogin,
  onCheckAuthenticity,
  onUpdateConcernStatus,
  onSavePersonnelRemarks,
  onVerifyResident,
}: AdminDashboardViewProps) {
  const uid = useId();
  const isStaffOrAdmin = Boolean(
    currentUser &&
      (currentUser.role === 'Barangay Admin' || currentUser.role === 'Barangay Staff')
  );

  const [searchText, setSearchText] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [filterAuthenticity, setFilterAuthenticity] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [queueViewMode, setQueueViewMode] = useState<'list' | 'map'>('list');
  const [selectedId, setSelectedId] = useState(() => concerns[0]?.id || '');

  const [authRemarks, setAuthRemarks] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');

  const [targetStatus, setTargetStatus] = useState<WorkflowStatus>('Under Review');
  const [assignedPersonnel, setAssignedPersonnel] = useState('');
  const [customPersonnel, setCustomPersonnel] = useState('');
  const [statusRemarks, setStatusRemarks] = useState('');
  const [statusError, setStatusError] = useState('');
  const [statusSuccess, setStatusSuccess] = useState('');

  const [lightboxOpen, setLightboxOpen] = useState(false);

  const userMap = useMemo(() => new Map(users.map((u) => [u.id, u])), [users]);

  const filteredConcerns = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return concerns.filter((c) => {
      if (filterCategory !== 'All' && c.category !== filterCategory) return false;
      if (filterStatus !== 'All' && c.status !== filterStatus) return false;
      if (filterAuthenticity !== 'All' && c.authenticity !== filterAuthenticity) {
        return false;
      }

      if (dateFrom && c.createdAt.slice(0, 10) < dateFrom) return false;
      if (dateTo && c.createdAt.slice(0, 10) > dateTo) return false;

      if (q) {
        const haystack = [
          c.referenceNumber,
          c.description,
          c.residentName,
          c.location?.barangay,
          c.location?.landmark,
          c.category,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [
    concerns,
    searchText,
    filterCategory,
    filterStatus,
    filterAuthenticity,
    dateFrom,
    dateTo,
  ]);

  const selectedConcern = useMemo(() => {
    return (
      filteredConcerns.find((c) => c.id === selectedId) ||
      concerns.find((c) => c.id === selectedId) ||
      filteredConcerns[0] ||
      null
    );
  }, [filteredConcerns, concerns, selectedId]);

  const [prevConcernId, setPrevConcernId] = useState<string | null>(null);
  const [prevStatusKey, setPrevStatusKey] = useState<string | null>(null);

  if (selectedConcern && selectedConcern.id !== prevConcernId) {
    setPrevConcernId(selectedConcern.id);
    setAuthRemarks(selectedConcern.closureReason || selectedConcern.remarks || '');
    setAuthError('');
    setAuthSuccess('');

    const existingPerson = selectedConcern.assignedPersonnel || '';
    if (!existingPerson) {
      setAssignedPersonnel('');
      setCustomPersonnel('');
    } else if (PERSONNEL_ROSTER.includes(existingPerson)) {
      setAssignedPersonnel(existingPerson);
      setCustomPersonnel('');
    } else {
      setAssignedPersonnel('__custom__');
      setCustomPersonnel(existingPerson);
    }

    setStatusRemarks(selectedConcern.remarks || '');
    setStatusError('');
    setStatusSuccess('');
  }

  const statusKey = selectedConcern
    ? `${selectedConcern.id}:${selectedConcern.status}`
    : null;
  if (selectedConcern && statusKey !== prevStatusKey) {
    setPrevStatusKey(statusKey);
    const idx = ALLOWED_PROGRESSION.indexOf(selectedConcern.status);
    const nextSuggested =
      idx >= 0 && idx < ALLOWED_PROGRESSION.length - 1
        ? ALLOWED_PROGRESSION[idx + 1]
        : ALLOWED_PROGRESSION[ALLOWED_PROGRESSION.length - 1];
    setTargetStatus(nextSuggested);
  }

  if (!isStaffOrAdmin) {
    return (
      <AccessGateCard
        variant="access-denied"
        title="Access Denied — Barangay Admin / Staff Required"
        description="Concern monitoring, authenticity checks, and workflow status updates are restricted to authorized Barangay Admin and Staff accounts."
        noticeTitle="Role Permission Check"
        noticeText="Sign in with a Barangay Admin or Staff account (or use the quick demo switcher) to inspect reports, flag authenticity, and update concern statuses."
        onOpenAuth={onOpenAuth}
        onQuickDemoLogin={onQuickDemoLogin}
      />
    );
  }

  const submitter = selectedConcern ? userMap.get(selectedConcern.residentId) : null;
  const effectivePersonnel =
    assignedPersonnel === '__custom__'
      ? customPersonnel.trim()
      : assignedPersonnel;

  function handleAuthenticityAction(
    flag: Exclude<AuthenticityFlag, 'Pending Review'>
  ) {
    if (!selectedConcern) return;
    const reasonTrimmed = authRemarks.trim();
    if ((flag === 'Duplicate' || flag === 'Invalid') && reasonTrimmed.length < 6) {
      setAuthError(
        `Please enter a clear closure reason/remarks (minimum 6 characters) before flagging as "${flag}".`
      );
      setAuthSuccess('');
      return;
    }

    setAuthError('');
    onCheckAuthenticity(selectedConcern.id, flag, reasonTrimmed);
    if (flag === 'Verified') {
      setAuthSuccess(
        'Concern marked as Verified. Workflow status progression is now unlocked.'
      );
    } else {
      setAuthSuccess(
        `Concern flagged as ${flag}, closed automatically, and closure reason recorded.`
      );
    }
  }

  function handleStatusSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedConcern) return;

    const check = validateStatusTransition(selectedConcern, targetStatus);
    if (!check.valid) {
      setStatusError(check.reason);
      setStatusSuccess('');
      return;
    }

    if (!effectivePersonnel) {
      setStatusError(
        'Please assign responsible Barangay or City personnel before advancing status.'
      );
      setStatusSuccess('');
      return;
    }

    if (!statusRemarks.trim()) {
      setStatusError(
        'Please add remarks describing the review, action, or resolution update.'
      );
      setStatusSuccess('');
      return;
    }

    setStatusError('');
    onUpdateConcernStatus(selectedConcern.id, {
      nextStatus: targetStatus,
      assignedPersonnel: effectivePersonnel,
      remarks: statusRemarks.trim(),
    });
    setStatusSuccess(
      `Status updated to "${targetStatus}" and synced to the Resident Tracker.`
    );
  }

  function handleSaveNotesOnly() {
    if (!selectedConcern) return;
    if (selectedConcern.authenticity !== 'Verified') {
      setStatusError(
        'Flag the concern as Verified first before saving personnel or workflow remarks.'
      );
      return;
    }
    if (!effectivePersonnel && !statusRemarks.trim()) {
      setStatusError('Enter assigned personnel or remarks to save.');
      return;
    }
    setStatusError('');
    onSavePersonnelRemarks(selectedConcern.id, {
      assignedPersonnel: effectivePersonnel,
      remarks: statusRemarks.trim(),
    });
    setStatusSuccess('Personnel assignment and remarks saved.');
  }

  const currentProgIndex = selectedConcern
    ? ALLOWED_PROGRESSION.indexOf(selectedConcern.status)
    : -1;
  const expectedNextStatus =
    currentProgIndex >= 0 && currentProgIndex < ALLOWED_PROGRESSION.length - 1
      ? ALLOWED_PROGRESSION[currentProgIndex + 1]
      : null;

  const hasActiveFilters = Boolean(
    searchText ||
      filterCategory !== 'All' ||
      filterStatus !== 'All' ||
      filterAuthenticity !== 'All' ||
      dateFrom ||
      dateTo
  );

  return (
    <div className="space-y-5">
      {/* Header + Filter Bar */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="text-2xl font-extrabold">
              Monitor Concerns &amp; Authenticity Operations
            </CardTitle>
            <CardDescription>
              Filter reports by category, status, authenticity, and date; verify authenticity; and enforce strict status progression.
            </CardDescription>
          </div>
          <Badge variant="secondary" className="text-xs font-semibold">
            Showing {filteredConcerns.length} of {concerns.length} concerns
          </Badge>
        </CardHeader>

        <CardContent className="space-y-3">
          <search>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
              <div className="space-y-1.5">
                <Label htmlFor={`${uid}-search`}>Search Ref # / Keyword</Label>
                <Input
                  id={`${uid}-search`}
                  type="search"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="BC-2026-0103 or Banay-banay"
                  className="h-9"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={`${uid}-cat`}>Category</Label>
                <Select value={filterCategory} onValueChange={setFilterCategory}>
                  <SelectTrigger id={`${uid}-cat`} className="h-9 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All Categories</SelectItem>
                    {CONCERN_CATEGORIES.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={`${uid}-stat`}>Status</Label>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger id={`${uid}-stat`} className="h-9 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All Statuses</SelectItem>
                    {ALL_STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={`${uid}-auth`}>Authenticity</Label>
                <Select
                  value={filterAuthenticity}
                  onValueChange={setFilterAuthenticity}
                >
                  <SelectTrigger id={`${uid}-auth`} className="h-9 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All Flags</SelectItem>
                    {AUTHENTICITY_FLAGS.map((a) => (
                      <SelectItem key={a} value={a}>
                        {a}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={`${uid}-from`}>Date From</Label>
                <Input
                  id={`${uid}-from`}
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="h-9"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={`${uid}-to`}>Date To</Label>
                <Input
                  id={`${uid}-to`}
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="h-9"
                />
              </div>
            </div>
          </search>

          {hasActiveFilters && (
            <div className="flex items-center gap-2 pt-1">
              <Filter className="size-3.5 text-muted-foreground" aria-hidden="true" />
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => {
                  setSearchText('');
                  setFilterCategory('All');
                  setFilterStatus('All');
                  setFilterAuthenticity('All');
                  setDateFrom('');
                  setDateTo('');
                }}
              >
                Clear All Filters
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Master-Detail Workspace: Queue/Map on Left, Inspector & Workflow Actions on Right */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader className="border-b pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base font-bold">
                  Concern Queue &amp; Live Map
                </CardTitle>
                <CardDescription>
                  Select a concern row or map pin to inspect &amp; update
                </CardDescription>
              </div>

              <Tabs
                value={queueViewMode}
                onValueChange={(v) => setQueueViewMode(v as 'list' | 'map')}
              >
                <TabsList>
                  <TabsTrigger value="list">
                    <ClipboardList className="size-3.5" aria-hidden="true" />
                    Queue Table
                  </TabsTrigger>
                  <TabsTrigger value="map">
                    <MapIcon className="size-3.5" aria-hidden="true" />
                    Cabuyao Map
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </CardHeader>

          <CardContent className="p-0">
            <Tabs value={queueViewMode}>
              <TabsContent value="list" className="m-0">
                {filteredConcerns.length === 0 ? (
                  <div className="p-8 text-center text-sm text-muted-foreground">
                    No concerns match the current filters.
                  </div>
                ) : (
                  <div className="max-h-[760px] overflow-y-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Reference &amp; Date</TableHead>
                          <TableHead>Category &amp; Area</TableHead>
                          <TableHead>Authenticity</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredConcerns.map((c) => {
                          const isSelected = selectedConcern?.id === c.id;
                          return (
                            <TableRow
                              key={c.id}
                              onClick={() => setSelectedId(c.id)}
                              className={`cursor-pointer ${
                                isSelected ? 'bg-primary/5' : ''
                              }`}
                            >
                              <TableCell className="align-top">
                                <button
                                  type="button"
                                  className="mono cursor-pointer text-left font-bold text-primary hover:underline"
                                  onClick={() => setSelectedId(c.id)}
                                >
                                  {c.referenceNumber}
                                </button>
                                <div className="text-xs text-muted-foreground">
                                  {formatDateShort(c.createdAt)}
                                </div>
                                <div className="mt-0.5 text-xs text-foreground">
                                  {c.residentName}
                                </div>
                              </TableCell>
                              <TableCell className="align-top">
                                <CategoryBadge category={c.category} />
                                <div className="mt-1 text-xs font-semibold">
                                  {c.location?.barangay}
                                </div>
                                <div className="max-w-[190px] truncate text-xs text-muted-foreground">
                                  {c.description}
                                </div>
                              </TableCell>
                              <TableCell className="align-top">
                                <AuthenticityBadge authenticity={c.authenticity} />
                              </TableCell>
                              <TableCell className="align-top">
                                <StatusBadge status={c.status} />
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="map" className="m-0 p-4">
                <CabuyaoMap
                  mode="monitor"
                  concerns={filteredConcerns}
                  selectedConcernId={selectedConcern?.id || null}
                  highlightedBarangay={selectedConcern?.location?.barangay || null}
                  onSelectConcern={(c) => setSelectedId(c.id)}
                  height={460}
                />
                <p className="mt-2 text-xs text-muted-foreground">
                  Click any colored concern pin on the Cabuyao GIS map to load its photo, details, authenticity check, and status update controls.
                </p>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Right: Concern Details + Authenticity + Strict Progression */}
        {selectedConcern ? (
          <Card className="lg:col-span-6">
            <CardHeader className="border-b pb-4">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="mono text-xl font-extrabold text-primary">
                  {selectedConcern.referenceNumber}
                </CardTitle>
                <CategoryBadge category={selectedConcern.category} />
                <AuthenticityBadge authenticity={selectedConcern.authenticity} />
                <StatusBadge status={selectedConcern.status} />
              </div>
              <CardDescription>
                Submitted {formatDateTime(selectedConcern.createdAt)} • Updated{' '}
                {formatDateTime(selectedConcern.updatedAt)}
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-5 pt-5">
              {/* Submitter Profile & Quick Verification */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-muted/35 p-3.5">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Submitting Resident Profile
                  </div>
                  <div className="mt-0.5 text-sm font-bold">
                    {selectedConcern.residentName}{' '}
                    <span className="font-normal text-xs text-muted-foreground">
                      ({selectedConcern.residentEmail})
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <VerificationBadge
                    status={submitter?.verificationStatus || 'Pending'}
                  />
                  {submitter && submitter.verificationStatus === 'Pending' && (
                    <Button
                      type="button"
                      size="xs"
                      className="bg-teal-700 hover:bg-teal-800"
                      onClick={() => onVerifyResident(submitter.id, 'Verified')}
                    >
                      <UserCheck className="size-3.5" aria-hidden="true" />
                      Verify Account Now
                    </Button>
                  )}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Concern Description
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-foreground">
                  {selectedConcern.description}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Photo Evidence
                    </h3>
                    {selectedConcern.photoDataUrl && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={() => setLightboxOpen(true)}
                      >
                        <Expand className="size-3" aria-hidden="true" />
                        Enlarge
                      </Button>
                    )}
                  </div>
                  {selectedConcern.photoDataUrl ? (
                    <img
                      src={selectedConcern.photoDataUrl}
                      alt={`Photo evidence for ${selectedConcern.referenceNumber}`}
                      onClick={() => setLightboxOpen(true)}
                      className="h-44 w-full cursor-zoom-in rounded-xl border object-cover"
                    />
                  ) : (
                    <div className="rounded-xl border bg-muted/40 p-4 text-xs text-muted-foreground">
                      No photo attached
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Map Coordinates
                    </h3>
                    <span className="mono text-xs text-muted-foreground">
                      {selectedConcern.location?.lat?.toFixed(5)},{' '}
                      {selectedConcern.location?.lng?.toFixed(5)}
                    </span>
                  </div>
                  <CabuyaoMap
                    mode="view"
                    selectedLocation={selectedConcern.location}
                    height={176}
                  />
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      {selectedConcern.location?.barangay} —{' '}
                      {selectedConcern.location?.landmark}
                    </span>
                  </div>
                </div>
              </div>

              {/* Step 1: Authenticity Check (Sequence Diagram Fig. 6 steps 11-17) */}
              <div className="space-y-3 rounded-xl border bg-muted/20 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold">Step 1: Authenticity Check</h3>
                  <AuthenticityBadge authenticity={selectedConcern.authenticity} />
                </div>

                {authError && (
                  <Alert variant="destructive" role="alert">
                    <AlertCircle className="size-4" aria-hidden="true" />
                    <AlertDescription>{authError}</AlertDescription>
                  </Alert>
                )}

                {authSuccess && (
                  <Alert className="border-emerald-300 bg-emerald-50 text-emerald-900" role="status">
                    <CheckCircle2 className="size-4 text-emerald-700" aria-hidden="true" />
                    <AlertDescription>{authSuccess}</AlertDescription>
                  </Alert>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor={`${uid}-auth-remarks`}>
                    Verification / Closure Remarks
                  </Label>
                  <span className="block text-xs text-muted-foreground">
                    Required when flagging as Duplicate or Invalid (automatically closes the concern with this reason).
                  </span>
                  <Textarea
                    id={`${uid}-auth-remarks`}
                    value={authRemarks}
                    onChange={(e) => {
                      setAuthRemarks(e.target.value);
                      if (authError) setAuthError('');
                    }}
                    placeholder="e.g., Confirmed legitimate issue on site, OR Duplicate of BC-2026-0101, OR Invalid test entry..."
                    className="min-h-20 bg-background"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    className="bg-teal-700 hover:bg-teal-800"
                    onClick={() => handleAuthenticityAction('Verified')}
                  >
                    <ShieldCheck className="size-4" aria-hidden="true" />
                    Mark as Verified
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    className="bg-amber-600 text-white hover:bg-amber-700"
                    onClick={() => handleAuthenticityAction('Duplicate')}
                  >
                    <Copy className="size-4" aria-hidden="true" />
                    Flag Duplicate &amp; Close
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    onClick={() => handleAuthenticityAction('Invalid')}
                  >
                    <Ban className="size-4" aria-hidden="true" />
                    Flag Invalid &amp; Close
                  </Button>
                </div>
              </div>

              {/* Step 2: Personnel Assignment & Strict Status Progression (Fig. 6 steps 18-25) */}
              <form
                onSubmit={handleStatusSubmit}
                noValidate
                className="space-y-3 rounded-xl border bg-background p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold">
                      Step 2: Personnel Assignment &amp; Status Progression
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Allowed order:{' '}
                      <strong>
                        Submitted → Under Review → In Progress → Resolved
                      </strong>
                      {expectedNextStatus &&
                      selectedConcern.authenticity === 'Verified'
                        ? ` (Next: ${expectedNextStatus})`
                        : ''}
                    </p>
                  </div>
                  <StatusBadge status={selectedConcern.status} />
                </div>

                {selectedConcern.status === 'Closed' && (
                  <Alert className="border-amber-300 bg-amber-50 text-amber-950">
                    <Ban className="size-4 text-amber-700" aria-hidden="true" />
                    <AlertDescription>
                      This concern is closed ({selectedConcern.authenticity}). Closure reason:{' '}
                      <strong>{selectedConcern.closureReason}</strong>
                    </AlertDescription>
                  </Alert>
                )}

                {statusError && (
                  <Alert variant="destructive" role="alert">
                    <AlertCircle className="size-4" aria-hidden="true" />
                    <AlertTitle>Status Update Rejected</AlertTitle>
                    <AlertDescription>{statusError}</AlertDescription>
                  </Alert>
                )}

                {statusSuccess && (
                  <Alert className="border-emerald-300 bg-emerald-50 text-emerald-900" role="status">
                    <CheckCircle2 className="size-4 text-emerald-700" aria-hidden="true" />
                    <AlertDescription>{statusSuccess}</AlertDescription>
                  </Alert>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor={`${uid}-personnel`}>
                      Assigned Responsible Personnel
                    </Label>
                    <Select
                      value={assignedPersonnel}
                      onValueChange={(val) => {
                        setAssignedPersonnel(val);
                        if (statusError) setStatusError('');
                      }}
                    >
                      <SelectTrigger id={`${uid}-personnel`} className="h-9 w-full">
                        <SelectValue placeholder="-- Select Personnel / Unit --" />
                      </SelectTrigger>
                      <SelectContent>
                        {PERSONNEL_ROSTER.map((person) => (
                          <SelectItem key={person} value={person}>
                            {person}
                          </SelectItem>
                        ))}
                        <SelectItem value="__custom__">
                          Other (Enter Custom Name)
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor={`${uid}-target-status`}>
                      Target Workflow Status
                    </Label>
                    <Select
                      value={targetStatus}
                      onValueChange={(val) => {
                        setTargetStatus(val as WorkflowStatus);
                        if (statusError) setStatusError('');
                      }}
                    >
                      <SelectTrigger id={`${uid}-target-status`} className="h-9 w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ALLOWED_PROGRESSION.map((st) => (
                          <SelectItem key={st} value={st}>
                            {st}
                            {st === selectedConcern.status ? ' (Current)' : ''}
                            {st === expectedNextStatus ? ' (Allowed Next)' : ''}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {assignedPersonnel === '__custom__' && (
                  <div className="space-y-1.5">
                    <Label htmlFor={`${uid}-custom-person`}>
                      Custom Personnel / Team Name
                    </Label>
                    <Input
                      id={`${uid}-custom-person`}
                      type="text"
                      value={customPersonnel}
                      onChange={(e) => setCustomPersonnel(e.target.value)}
                      placeholder="e.g., Engr. Lorna Bautista (Barangay Infrastructure)"
                      className="h-9"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor={`${uid}-status-remarks`}>
                    Official Progress Remarks
                  </Label>
                  <Textarea
                    id={`${uid}-status-remarks`}
                    value={statusRemarks}
                    onChange={(e) => {
                      setStatusRemarks(e.target.value);
                      if (statusError) setStatusError('');
                    }}
                    placeholder="Describe inspection notes, dispatch instructions, or resolution proof..."
                    className="min-h-20"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button type="submit" size="sm">
                    <CheckCircle2 className="size-4" aria-hidden="true" />
                    Advance Status &amp; Save Update
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleSaveNotesOnly}
                  >
                    <Save className="size-4" aria-hidden="true" />
                    Save Personnel / Remarks Only
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        ) : (
          <Card className="lg:col-span-6">
            <CardContent className="p-8 text-center text-sm text-muted-foreground">
              Select a concern from the queue or map to inspect details.
            </CardContent>
          </Card>
        )}
      </div>

      {/* Photo Lightbox Dialog */}
      <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle className="mono">
              {selectedConcern?.referenceNumber} — Evidence Photo
            </DialogTitle>
          </DialogHeader>
          {selectedConcern?.photoDataUrl && (
            <img
              src={selectedConcern.photoDataUrl}
              alt={`Full preview for ${selectedConcern.referenceNumber}`}
              className="max-h-[72dvh] w-full rounded-lg bg-slate-950 object-contain"
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
