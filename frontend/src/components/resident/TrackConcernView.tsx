import { useId, useState } from 'react';
import {
  AlertCircle,
  Ban,
  Calendar,
  Clock,
  Copy,
  MapPin,
  Search,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import CabuyaoMap from '@/components/map/CabuyaoMap';
import {
  AuthenticityBadge,
  CategoryBadge,
  StatusBadge,
  VerificationBadge,
} from '@/components/shared/StatusBadges';
import { WorkflowStepper } from '@/components/shared/WorkflowStepper';
import { formatDateTime } from '@/services/localStoreService';
import type { ConcernRecord, UserAccount } from '@/types/domain';

interface TrackConcernViewProps {
  concerns: ConcernRecord[];
  users: UserAccount[];
  currentUser: UserAccount | null;
  initialRefNumber?: string;
}

export function TrackConcernView({
  concerns,
  users,
  currentUser,
  initialRefNumber = '',
}: TrackConcernViewProps) {
  const uid = useId();
  const [queryRef, setQueryRef] = useState(initialRefNumber || 'BC-2026-0102');
  const [searchedRef, setSearchedRef] = useState(initialRefNumber || 'BC-2026-0102');
  const [inputError, setInputError] = useState('');
  const [prevInitialRef, setPrevInitialRef] = useState(initialRefNumber);

  if (initialRefNumber && initialRefNumber !== prevInitialRef) {
    setPrevInitialRef(initialRefNumber);
    setQueryRef(initialRefNumber);
    setSearchedRef(initialRefNumber);
    setInputError('');
  }

  function handleLookupSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = queryRef.trim().toUpperCase();
    if (!cleaned) {
      setInputError(
        'Please enter a reference number (for example: BC-2026-0102).'
      );
      return;
    }
    setInputError('');
    setSearchedRef(cleaned);
  }

  function handleSelectQuickRef(ref: string) {
    setQueryRef(ref);
    setSearchedRef(ref);
    setInputError('');
  }

  const matchedConcern = searchedRef
    ? concerns.find(
        (c) => c.referenceNumber.toUpperCase() === searchedRef.toUpperCase()
      ) || null
    : null;

  const submitter = matchedConcern
    ? users.find((u) => u.id === matchedConcern.residentId) || null
    : null;

  const myConcerns = currentUser
    ? concerns.filter((c) => c.residentId === currentUser.id)
    : [];

  const isClosed = Boolean(
    matchedConcern &&
      (matchedConcern.status === 'Closed' ||
        matchedConcern.authenticity === 'Duplicate' ||
        matchedConcern.authenticity === 'Invalid')
  );

  return (
    <div className="space-y-5">
      {/* Reference Search Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl font-extrabold">
            Track Community Concern Status
          </CardTitle>
          <CardDescription>
            Enter your BarangayConnect reference number (
            <code className="mono rounded bg-muted px-1.5 py-0.5 text-xs">
              BC-2026-XXXX
            </code>
            ) to inspect resolution progress, assigned personnel, official remarks, and authenticity decisions.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <search>
            <form
              onSubmit={handleLookupSubmit}
              noValidate
              className="flex flex-wrap items-start gap-2.5"
            >
              <div className="min-w-[260px] flex-1 space-y-1.5">
                <Label htmlFor={`${uid}-ref-input`} className="visually-hidden">
                  Concern Reference Number
                </Label>
                <Input
                  id={`${uid}-ref-input`}
                  name="referenceNumber"
                  type="search"
                  className="mono h-10 text-base md:text-sm"
                  value={queryRef}
                  aria-invalid={Boolean(inputError)}
                  aria-describedby={inputError ? `${uid}-ref-err` : undefined}
                  onChange={(e) => {
                    setQueryRef(e.target.value);
                    if (inputError) setInputError('');
                  }}
                  placeholder="Enter reference number e.g. BC-2026-0102"
                  autoCorrect="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                />
                {inputError && (
                  <p
                    id={`${uid}-ref-err`}
                    className="flex items-center gap-1 text-xs font-medium text-destructive"
                  >
                    <AlertCircle className="size-3.5" aria-hidden="true" />
                    {inputError}
                  </p>
                )}
              </div>

              <Button type="submit" className="h-10">
                <Search className="size-4" aria-hidden="true" />
                Track Concern
              </Button>
            </form>
          </search>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-muted-foreground">
              Sample Records:
            </span>
            {[
              'BC-2026-0101',
              'BC-2026-0102',
              'BC-2026-0103',
              'BC-2026-0105',
              'BC-2026-0107',
            ].map((ref) => (
              <Button
                key={ref}
                type="button"
                size="xs"
                className="mono"
                variant={searchedRef === ref ? 'default' : 'outline'}
                onClick={() => handleSelectQuickRef(ref)}
              >
                {ref}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Not Found State */}
      {searchedRef && !matchedConcern && (
        <Alert variant="destructive" role="alert">
          <AlertCircle className="size-4" aria-hidden="true" />
          <AlertTitle>
            Concern Reference Not Found: &ldquo;{searchedRef}&rdquo;
          </AlertTitle>
          <AlertDescription>
            No community concern matched that reference number. Please verify the format (
            <code className="mono">BC-2026-XXXX</code>) and try again, or choose one of your submitted concerns below.
          </AlertDescription>
        </Alert>
      )}

      {/* Found Concern Detail */}
      {matchedConcern && (
        <Card>
          <CardHeader className="border-b bg-muted/40">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="mono text-xl font-extrabold text-primary">
                    {matchedConcern.referenceNumber}
                  </span>
                  <CategoryBadge category={matchedConcern.category} />
                  <StatusBadge status={matchedConcern.status} />
                  <AuthenticityBadge authenticity={matchedConcern.authenticity} />
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3.5" aria-hidden="true" />
                    {matchedConcern.location?.barangay} —{' '}
                    {matchedConcern.location?.landmark}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="size-3.5" aria-hidden="true" />
                    Submitted: {formatDateTime(matchedConcern.createdAt)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="size-3.5" aria-hidden="true" />
                    Updated: {formatDateTime(matchedConcern.updatedAt)}
                  </span>
                </div>
              </div>

              {submitter && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-muted-foreground">
                    Reporter:{' '}
                    <strong className="text-foreground">
                      {matchedConcern.residentName}
                    </strong>
                  </span>
                  <VerificationBadge status={submitter.verificationStatus} />
                </div>
              )}
            </div>
          </CardHeader>

          <CardContent className="space-y-6 pt-5">
            {isClosed ? (
              <Alert variant="destructive">
                {matchedConcern.authenticity === 'Duplicate' ? (
                  <Copy className="size-4" aria-hidden="true" />
                ) : (
                  <Ban className="size-4" aria-hidden="true" />
                )}
                <AlertTitle>
                  Concern Closed — Flagged as {matchedConcern.authenticity}
                </AlertTitle>
                <AlertDescription className="space-y-1">
                  <p>
                    <strong>Closure Reason:</strong>{' '}
                    {matchedConcern.closureReason ||
                      matchedConcern.remarks ||
                      'Closed during Barangay authenticity review.'}
                  </p>
                  <p className="text-xs">
                    Closed on {formatDateTime(matchedConcern.updatedAt)} • Reviewed by{' '}
                    {matchedConcern.assignedPersonnel || 'Barangay Operations Desk'}
                  </p>
                </AlertDescription>
              </Alert>
            ) : (
              <WorkflowStepper status={matchedConcern.status} />
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-xl border bg-muted/30 p-4">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  <UserCheck className="size-3.5" aria-hidden="true" />
                  Assigned Responsible Personnel
                </div>
                <div className="mt-1.5 text-sm font-bold text-foreground">
                  {matchedConcern.assignedPersonnel ||
                    'Awaiting Barangay Assignment'}
                </div>
              </div>

              <div className="rounded-xl border bg-muted/30 p-4">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  <Wrench className="size-3.5" aria-hidden="true" />
                  Latest Barangay Remarks
                </div>
                <div className="mt-1.5 text-sm text-foreground">
                  {matchedConcern.remarks ||
                    (matchedConcern.authenticity === 'Pending Review'
                      ? 'Submitted and queued for initial Barangay authenticity verification.'
                      : 'No additional remarks recorded yet.')}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="space-y-4">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Reported Description
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-foreground">
                    {matchedConcern.description}
                  </p>
                </div>

                {matchedConcern.photoDataUrl && (
                  <div>
                    <h3 className="mb-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Attached Photo Evidence
                    </h3>
                    <img
                      src={matchedConcern.photoDataUrl}
                      alt={`Photo evidence for ${matchedConcern.referenceNumber}`}
                      className="max-h-60 w-full rounded-xl border object-cover"
                    />
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Tagged Cabuyao Map Pin
                  </h3>
                  <span className="mono text-xs text-muted-foreground">
                    {matchedConcern.location?.lat?.toFixed(5)},{' '}
                    {matchedConcern.location?.lng?.toFixed(5)}
                  </span>
                </div>
                <CabuyaoMap
                  mode="view"
                  selectedLocation={matchedConcern.location}
                  height={280}
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Audit &amp; Status History
              </h3>
              <div className="space-y-2">
                {(matchedConcern.history || []).map((entry, i) => (
                  <div
                    key={`${entry.timestamp}-${i}`}
                    className="flex flex-wrap items-baseline justify-between gap-2 rounded-lg border-l-4 border-l-primary bg-muted/35 px-3.5 py-2.5 text-sm"
                  >
                    <div>
                      <strong className="font-semibold">{entry.action}</strong>{' '}
                      <span className="text-muted-foreground">
                        ({entry.status})
                      </span>{' '}
                      — <span>{entry.remarks}</span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {entry.actor} • {formatDateTime(entry.timestamp)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Logged-in Resident's Submitted Concerns */}
      {currentUser && myConcerns.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-bold">
              Your Submitted Concerns ({myConcerns.length})
            </CardTitle>
            <CardDescription>
              Select any reference number to inspect live status updates above.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Reference #</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Barangay</TableHead>
                  <TableHead>Authenticity</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Last Updated</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {myConcerns.map((c) => (
                  <TableRow
                    key={c.id}
                    className={
                      matchedConcern?.id === c.id ? 'bg-primary/5' : undefined
                    }
                  >
                    <TableCell className="mono font-bold text-primary">
                      {c.referenceNumber}
                    </TableCell>
                    <TableCell>
                      <CategoryBadge category={c.category} />
                    </TableCell>
                    <TableCell>{c.location?.barangay}</TableCell>
                    <TableCell>
                      <AuthenticityBadge authenticity={c.authenticity} />
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={c.status} />
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDateTime(c.updatedAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => handleSelectQuickRef(c.referenceNumber)}
                      >
                        View Status
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
