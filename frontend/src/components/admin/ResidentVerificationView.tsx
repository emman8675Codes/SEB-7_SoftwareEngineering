import { useMemo, useState } from 'react';
import { Clock, RotateCcw, ShieldCheck, UserCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { AccessGateCard } from '@/components/auth/AccessGateCard';
import { VerificationBadge } from '@/components/shared/StatusBadges';
import { formatDateTime } from '@/services/localStoreService';
import type { ConcernRecord, UserAccount, VerificationStatus } from '@/types/domain';

interface ResidentVerificationViewProps {
  currentUser: UserAccount | null;
  users: UserAccount[];
  concerns: ConcernRecord[];
  onVerifyResident: (userId: string, nextStatus: VerificationStatus) => void;
  onQuickDemoLogin: (userId: string) => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
}

export function ResidentVerificationView({
  currentUser,
  users,
  concerns,
  onVerifyResident,
  onQuickDemoLogin,
  onOpenAuth,
}: ResidentVerificationViewProps) {
  const [filterStatus, setFilterStatus] = useState<'All' | VerificationStatus>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const isStaffOrAdmin = Boolean(
    currentUser &&
      (currentUser.role === 'Barangay Admin' || currentUser.role === 'Barangay Staff')
  );

  const residents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users
      .filter((u) => u.role === 'Resident')
      .filter((u) => {
        if (filterStatus !== 'All' && u.verificationStatus !== filterStatus) {
          return false;
        }
        if (q) {
          const hay =
            `${u.name} ${u.email} ${u.barangay} ${u.address} ${u.contact}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [users, filterStatus, searchQuery]);

  const pendingCount = users.filter(
    (u) => u.role === 'Resident' && u.verificationStatus === 'Pending'
  ).length;
  const verifiedCount = users.filter(
    (u) => u.role === 'Resident' && u.verificationStatus === 'Verified'
  ).length;

  if (!isStaffOrAdmin) {
    return (
      <AccessGateCard
        variant="access-denied"
        title="Access Denied — Barangay Admin / Staff Required"
        description="Only Barangay Admin or Staff can approve resident account verification requests."
        noticeTitle="Role Permission Check"
        noticeText="Sign in with a Barangay Admin or Staff account to verify registered Cabuyao residents."
        onOpenAuth={onOpenAuth}
        onQuickDemoLogin={onQuickDemoLogin}
      />
    );
  }

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="text-2xl font-extrabold">
              Resident Account Verification Queue
            </CardTitle>
            <CardDescription>
              Verify Cabuyao resident registrations (Pending vs. Verified) per Use Case Diagram (Fig. 1).
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge
              variant="outline"
              className="border-yellow-300 bg-yellow-50 text-yellow-900 font-semibold"
            >
              <Clock aria-hidden="true" />
              {pendingCount} Pending
            </Badge>
            <Badge
              variant="outline"
              className="border-emerald-300 bg-emerald-50 text-emerald-800 font-semibold"
            >
              <ShieldCheck aria-hidden="true" />
              {verifiedCount} Verified
            </Badge>
          </div>
        </CardHeader>

        <CardContent>
          <search>
            <div className="flex flex-wrap items-center gap-3">
              <Input
                type="search"
                aria-label="Search residents by name, email, or barangay"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search resident name, email, or barangay..."
                className="h-9 min-w-[240px] flex-1"
              />
              <div className="flex flex-wrap gap-1.5">
                {(['All', 'Pending', 'Verified'] as const).map((status) => (
                  <Button
                    key={status}
                    type="button"
                    size="sm"
                    variant={filterStatus === status ? 'default' : 'outline'}
                    onClick={() => setFilterStatus(status)}
                  >
                    {status}
                  </Button>
                ))}
              </div>
            </div>
          </search>
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Resident Name &amp; Contact</TableHead>
                <TableHead>Cabuyao Barangay &amp; Address</TableHead>
                <TableHead>Reports Filed</TableHead>
                <TableHead>Registered</TableHead>
                <TableHead>Verification Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {residents.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="py-8 text-center text-sm text-muted-foreground"
                  >
                    No resident accounts match the current filter.
                  </TableCell>
                </TableRow>
              ) : (
                residents.map((res) => {
                  const reportCount = concerns.filter(
                    (c) => c.residentId === res.id
                  ).length;
                  return (
                    <TableRow key={res.id}>
                      <TableCell>
                        <div className="font-bold text-foreground">{res.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {res.email}
                        </div>
                        <div className="mono text-xs text-muted-foreground">
                          {res.contact}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="font-semibold">{res.barangay}</div>
                        <div className="text-xs text-muted-foreground">
                          {res.address}
                        </div>
                      </TableCell>
                      <TableCell className="mono font-bold">
                        {reportCount}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        <div>{formatDateTime(res.createdAt)}</div>
                        {res.verifiedBy && (
                          <div className="mt-0.5 text-emerald-700">
                            By {res.verifiedBy}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <VerificationBadge status={res.verificationStatus} />
                      </TableCell>
                      <TableCell className="text-right">
                        {res.verificationStatus === 'Pending' ? (
                          <Button
                            type="button"
                            size="sm"
                            className="bg-teal-700 hover:bg-teal-800"
                            onClick={() => onVerifyResident(res.id, 'Verified')}
                          >
                            <UserCheck className="size-3.5" aria-hidden="true" />
                            Verify Account
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => onVerifyResident(res.id, 'Pending')}
                          >
                            <RotateCcw className="size-3.5" aria-hidden="true" />
                            Set Pending
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
