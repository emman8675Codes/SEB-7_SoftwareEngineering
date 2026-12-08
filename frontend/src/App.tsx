import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { AuthDialog } from '@/components/auth/AuthDialog';
import { AdminAnalyticsView } from '@/components/admin/AdminAnalyticsView';
import { AdminDashboardView } from '@/components/admin/AdminDashboardView';
import { ResidentVerificationView } from '@/components/admin/ResidentVerificationView';
import { AppFooter } from '@/components/layout/AppFooter';
import { AppHeader } from '@/components/layout/AppHeader';
import { SubmitConcernView } from '@/components/resident/SubmitConcernView';
import { TrackConcernView } from '@/components/resident/TrackConcernView';
import { validateStatusTransition } from '@/data/cabuyaoData';
import {
  generateReferenceNumber,
  loadConcerns,
  loadSessionUserId,
  loadUsers,
  resetAllDemoData,
  saveConcerns,
  saveSessionUserId,
  saveUsers,
} from '@/services/localStoreService';
import type {
  AuthenticityFlag,
  ConcernCategory,
  ConcernRecord,
  GeoLocation,
  TabId,
  UserAccount,
  VerificationStatus,
  WorkflowStatus,
} from '@/types/domain';

const TAB_TITLES: Record<TabId, string> = {
  submit: 'Submit a Concern | BarangayConnect Cabuyao',
  track: 'Track Concern Status | BarangayConnect Cabuyao',
  admin: 'Monitor & Manage Concerns | BarangayConnect Cabuyao',
  'verify-residents': 'Verify Resident Accounts | BarangayConnect Cabuyao',
  analytics: 'Data Analysis & Authenticity Reports | BarangayConnect Cabuyao',
};

export default function App() {
  const [users, setUsers] = useState<UserAccount[]>(() => loadUsers());
  const [concerns, setConcerns] = useState<ConcernRecord[]>(() => loadConcerns());
  const [sessionUserId, setSessionUserId] = useState<string>(() =>
    loadSessionUserId()
  );

  const [activeTab, setActiveTab] = useState<TabId>('submit');
  const [trackerRef, setTrackerRef] = useState('');
  const [authDialog, setAuthDialog] = useState<{
    open: boolean;
    mode: 'login' | 'register';
  }>({ open: false, mode: 'login' });
  const [resetDialogOpen, setResetDialogOpen] = useState(false);

  const currentUser = useMemo(
    () => users.find((u) => u.id === sessionUserId) || null,
    [users, sessionUserId]
  );

  useEffect(() => {
    document.title = TAB_TITLES[activeTab];
  }, [activeTab]);

  useEffect(() => {
    saveUsers(users);
  }, [users]);

  useEffect(() => {
    saveConcerns(concerns);
  }, [concerns]);

  useEffect(() => {
    saveSessionUserId(sessionUserId);
  }, [sessionUserId]);

  function handleSelectTab(tabId: TabId) {
    setActiveTab(tabId);
  }

  function handleSwitchDemoUser(userId: string) {
    const target = users.find((u) => u.id === userId);
    if (!target) return;
    setSessionUserId(target.id);
    if (
      (target.role === 'Barangay Admin' || target.role === 'Barangay Staff') &&
      activeTab === 'submit'
    ) {
      setActiveTab('admin');
    } else if (
      target.role === 'Resident' &&
      (activeTab === 'admin' ||
        activeTab === 'verify-residents' ||
        activeTab === 'analytics')
    ) {
      setActiveTab('submit');
    }
    toast.info(`Switched active session to ${target.name} (${target.role}).`);
  }

  function handleLoginSuccess(user: UserAccount) {
    setSessionUserId(user.id);
    setAuthDialog({ open: false, mode: 'login' });
    if (user.role === 'Barangay Admin' || user.role === 'Barangay Staff') {
      setActiveTab('admin');
    }
    toast.success(`Welcome back, ${user.name}!`);
  }

  function handleRegisterSuccess(newUser: UserAccount) {
    setUsers((prev) => [...prev, newUser]);
    setSessionUserId(newUser.id);
    setAuthDialog({ open: false, mode: 'login' });
    if (
      newUser.role === 'Barangay Admin' ||
      newUser.role === 'Barangay Staff'
    ) {
      setActiveTab('admin');
    }
    toast.success(
      newUser.role === 'Resident'
        ? `Registered ${newUser.name}. Account is Pending verification by Barangay Admin.`
        : `Registered ${newUser.name} (${newUser.role}).`
    );
  }

  function handleLogout() {
    setSessionUserId('');
    if (
      activeTab === 'admin' ||
      activeTab === 'verify-residents' ||
      activeTab === 'analytics'
    ) {
      setActiveTab('submit');
    }
    toast.info('Signed out of BarangayConnect.');
  }

  function handleSubmitConcern({
    category,
    description,
    photoDataUrl,
    photoName,
    location,
  }: {
    category: ConcernCategory;
    description: string;
    photoDataUrl: string;
    photoName: string;
    location: GeoLocation;
  }): ConcernRecord {
    const now = new Date().toISOString();
    const referenceNumber = generateReferenceNumber(concerns);
    const actorName = currentUser?.name || 'Resident';
    const newConcern: ConcernRecord = {
      id: referenceNumber,
      referenceNumber,
      residentId: currentUser?.id || 'usr-res-verified',
      residentName: actorName,
      residentEmail: currentUser?.email || '',
      category,
      description,
      location,
      photoDataUrl,
      photoName,
      authenticity: 'Pending Review',
      status: 'Submitted',
      assignedPersonnel: '',
      remarks: '',
      closureReason: '',
      createdAt: now,
      updatedAt: now,
      resolvedAt: null,
      history: [
        {
          action: 'Submitted',
          status: 'Submitted',
          actor: actorName,
          remarks: `Submitted with map coordinates (${location.lat.toFixed(5)}, ${location.lng.toFixed(5)}).`,
          timestamp: now,
        },
      ],
    };

    setConcerns((prev) => [newConcern, ...prev]);
    toast.success(`Concern ${referenceNumber} submitted!`);
    return newConcern;
  }

  function handleVerifyResident(
    userId: string,
    nextVerificationStatus: VerificationStatus
  ) {
    const now = new Date().toISOString();
    const verifier = currentUser?.name || 'Barangay Admin';
    setUsers((prev) =>
      prev.map((u) =>
        u.id === userId
          ? {
              ...u,
              verificationStatus: nextVerificationStatus,
              verifiedAt: nextVerificationStatus === 'Verified' ? now : null,
              verifiedBy:
                nextVerificationStatus === 'Verified' ? verifier : null,
            }
          : u
      )
    );
    const targetUser = users.find((u) => u.id === userId);
    if (nextVerificationStatus === 'Verified') {
      toast.success(
        `${targetUser?.name || 'Resident'} account marked as Verified.`
      );
    } else {
      toast.warning(
        `${targetUser?.name || 'Resident'} account reverted to Pending.`
      );
    }
  }

  function handleCheckAuthenticity(
    concernId: string,
    flag: Exclude<AuthenticityFlag, 'Pending Review'>,
    remarksText: string
  ) {
    const now = new Date().toISOString();
    const actor = currentUser?.name || 'Barangay Operations';
    setConcerns((prev) =>
      prev.map((c) => {
        if (c.id !== concernId) return c;
        const isClosedFlag = flag === 'Duplicate' || flag === 'Invalid';
        const nextStatus: WorkflowStatus = isClosedFlag
          ? 'Closed'
          : c.status === 'Closed'
            ? 'Submitted'
            : c.status;
        const nextRemarks =
          remarksText ||
          (flag === 'Verified' ? 'Verified authentic community concern.' : '');
        const actionLabel = isClosedFlag
          ? `Flagged ${flag} & Closed`
          : 'Authenticity Verified';

        return {
          ...c,
          authenticity: flag,
          status: nextStatus,
          remarks: nextRemarks,
          closureReason: isClosedFlag ? nextRemarks : '',
          assignedPersonnel: c.assignedPersonnel || actor,
          updatedAt: now,
          history: [
            ...(c.history || []),
            {
              action: actionLabel,
              status: nextStatus,
              actor,
              remarks: nextRemarks,
              timestamp: now,
            },
          ],
        };
      })
    );

    if (flag === 'Verified') {
      toast.success('Concern marked Verified.');
    } else {
      toast.warning(`Concern flagged ${flag} and closed automatically.`);
    }
  }

  function handleUpdateConcernStatus(
    concernId: string,
    {
      nextStatus,
      assignedPersonnel,
      remarks,
    }: {
      nextStatus: WorkflowStatus;
      assignedPersonnel: string;
      remarks: string;
    }
  ) {
    const target = concerns.find((c) => c.id === concernId);
    const check = validateStatusTransition(target, nextStatus);
    if (!check.valid) {
      toast.error(check.reason);
      return;
    }

    const now = new Date().toISOString();
    const actor = currentUser?.name || 'Barangay Operations';
    setConcerns((prev) =>
      prev.map((c) => {
        if (c.id !== concernId) return c;
        return {
          ...c,
          status: nextStatus,
          assignedPersonnel,
          remarks,
          updatedAt: now,
          resolvedAt: nextStatus === 'Resolved' ? now : c.resolvedAt,
          history: [
            ...(c.history || []),
            {
              action: 'Status Updated',
              status: nextStatus,
              actor,
              remarks: `[Assigned: ${assignedPersonnel}] ${remarks}`,
              timestamp: now,
            },
          ],
        };
      })
    );
    toast.success(`${concernId} updated to ${nextStatus}.`);
  }

  function handleSavePersonnelRemarks(
    concernId: string,
    {
      assignedPersonnel,
      remarks,
    }: { assignedPersonnel: string; remarks: string }
  ) {
    const now = new Date().toISOString();
    const actor = currentUser?.name || 'Barangay Operations';
    setConcerns((prev) =>
      prev.map((c) => {
        if (c.id !== concernId) return c;
        return {
          ...c,
          assignedPersonnel: assignedPersonnel || c.assignedPersonnel,
          remarks: remarks || c.remarks,
          updatedAt: now,
          history: [
            ...(c.history || []),
            {
              action: 'Assignment / Remarks Saved',
              status: c.status,
              actor,
              remarks: `${assignedPersonnel ? `[Assigned: ${assignedPersonnel}] ` : ''}${remarks}`,
              timestamp: now,
            },
          ],
        };
      })
    );
    toast.success(`Saved notes for ${concernId}.`);
  }

  function handleTrackReference(refNum: string) {
    setTrackerRef(refNum);
    setActiveTab('track');
  }

  function handleConfirmResetDemo() {
    const restored = resetAllDemoData();
    setUsers(restored.users);
    setConcerns(restored.concerns);
    setSessionUserId(restored.sessionUserId);
    setActiveTab('submit');
    setResetDialogOpen(false);
    toast.success('Restored initial Cabuyao demo dataset.');
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <a
        href="#main-content"
        className="visually-hidden fixed top-2 left-2 z-50 rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground shadow-md"
      >
        Skip to main content
      </a>

      <AppHeader
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        currentUser={currentUser}
        users={users}
        concerns={concerns}
        onSwitchDemoUser={handleSwitchDemoUser}
        onOpenAuth={(mode) => setAuthDialog({ open: true, mode })}
        onLogout={handleLogout}
        onRequestResetDemo={() => setResetDialogOpen(true)}
      />

      <main
        id="main-content"
        className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-12"
      >
        {activeTab === 'submit' && (
          <SubmitConcernView
            currentUser={currentUser}
            onOpenAuth={(mode) => setAuthDialog({ open: true, mode })}
            onQuickDemoLogin={handleSwitchDemoUser}
            onSubmitConcern={handleSubmitConcern}
            onTrackReference={handleTrackReference}
          />
        )}

        {activeTab === 'track' && (
          <TrackConcernView
            concerns={concerns}
            users={users}
            currentUser={currentUser}
            initialRefNumber={trackerRef}
          />
        )}

        {activeTab === 'admin' && (
          <AdminDashboardView
            currentUser={currentUser}
            concerns={concerns}
            users={users}
            onOpenAuth={(mode) => setAuthDialog({ open: true, mode })}
            onQuickDemoLogin={handleSwitchDemoUser}
            onCheckAuthenticity={handleCheckAuthenticity}
            onUpdateConcernStatus={handleUpdateConcernStatus}
            onSavePersonnelRemarks={handleSavePersonnelRemarks}
            onVerifyResident={handleVerifyResident}
          />
        )}

        {activeTab === 'verify-residents' && (
          <ResidentVerificationView
            currentUser={currentUser}
            users={users}
            concerns={concerns}
            onVerifyResident={handleVerifyResident}
            onQuickDemoLogin={handleSwitchDemoUser}
            onOpenAuth={(mode) => setAuthDialog({ open: true, mode })}
          />
        )}

        {activeTab === 'analytics' && (
          <AdminAnalyticsView
            currentUser={currentUser}
            concerns={concerns}
            users={users}
            onQuickDemoLogin={handleSwitchDemoUser}
            onOpenAuth={(mode) => setAuthDialog({ open: true, mode })}
          />
        )}
      </main>

      <AppFooter />

      <AuthDialog
        open={authDialog.open}
        mode={authDialog.mode}
        users={users}
        onLoginSuccess={handleLoginSuccess}
        onRegisterSuccess={handleRegisterSuccess}
        onQuickDemoLogin={(id) => {
          handleSwitchDemoUser(id);
          setAuthDialog({ open: false, mode: 'login' });
        }}
        onOpenChange={(open) =>
          setAuthDialog((prev) => ({ ...prev, open }))
        }
      />

      <Dialog open={resetDialogOpen} onOpenChange={setResetDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Restore Initial Cabuyao Demo Data?</DialogTitle>
            <DialogDescription>
              This clears newly submitted concerns and registered test accounts in{' '}
              <code className="mono">localStorage</code> and restores the original 10 pre-seeded Cabuyao reports and demo users.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setResetDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmResetDemo}
            >
              Reset Seed Data
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
