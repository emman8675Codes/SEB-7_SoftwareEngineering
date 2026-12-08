import { useState } from 'react';
import {
  BarChart3,
  ClipboardList,
  LogIn,
  LogOut,
  MapPinPlus,
  Menu,
  RotateCcw,
  Search,
  Shield,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { VerificationBadge } from '@/components/shared/StatusBadges';
import type { ConcernRecord, TabId, UserAccount } from '@/types/domain';

interface AppHeaderProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  currentUser: UserAccount | null;
  users: UserAccount[];
  concerns: ConcernRecord[];
  onSwitchDemoUser: (userId: string) => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onLogout: () => void;
  onRequestResetDemo: () => void;
}

export function AppHeader({
  activeTab,
  onSelectTab,
  currentUser,
  users,
  concerns,
  onSwitchDemoUser,
  onOpenAuth,
  onLogout,
  onRequestResetDemo,
}: AppHeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isStaffOrAdmin = Boolean(
    currentUser &&
      (currentUser.role === 'Barangay Admin' || currentUser.role === 'Barangay Staff')
  );

  const pendingVerificationCount = users.filter(
    (u) => u.role === 'Resident' && u.verificationStatus === 'Pending'
  ).length;

  const pendingReviewCount = concerns.filter(
    (c) => c.authenticity === 'Pending Review'
  ).length;

  const demoPresets = [
    { id: 'usr-res-verified', label: 'Resident (Verified)' },
    { id: 'usr-res-pending', label: 'Resident (Pending)' },
    { id: 'usr-admin-1', label: 'Barangay Admin' },
    { id: 'usr-staff-1', label: 'Barangay Staff' },
  ];

  interface NavItem {
    id: TabId;
    label: string;
    icon: typeof MapPinPlus;
    count?: number;
    show: boolean;
  }

  const allNavItems: NavItem[] = [
    { id: 'submit', label: 'Submit Concern', icon: MapPinPlus, show: true },
    { id: 'track', label: 'Track Concern', icon: Search, show: true },
    {
      id: 'admin',
      label: 'Monitor & Manage',
      icon: ClipboardList,
      count: isStaffOrAdmin ? pendingReviewCount : 0,
      show: isStaffOrAdmin,
    },
    {
      id: 'verify-residents',
      label: 'Verify Residents',
      icon: UserCheck,
      count: isStaffOrAdmin ? pendingVerificationCount : 0,
      show: isStaffOrAdmin,
    },
    {
      id: 'analytics',
      label: 'Reports & Analysis',
      icon: BarChart3,
      show: isStaffOrAdmin,
    },
  ];
  const navItems = allNavItems.filter((item) => item.show);

  function handleNavClick(id: TabId) {
    onSelectTab(id);
    setMobileMenuOpen(false);
  }

  return (
    <div className="no-print sticky top-0 z-40">
      <header className="border-b-4 border-amber-400 bg-gradient-to-br from-slate-950 via-[#0c2340] to-[#0f3560] text-slate-50 shadow-md">
        {/* Top Civic Banner */}
        <div className="border-b border-white/10 bg-black/25">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-xs text-slate-300">
            <span className="inline-flex items-center gap-1.5 font-semibold text-amber-300">
              <Shield className="size-3.5" aria-hidden="true" />
              IHELP Protection Pillar • City of Cabuyao, Laguna
            </span>
            <span className="hidden sm:inline">
              University of Cabuyao (PnC) • CCS Group SEB-7
            </span>
          </div>
        </div>

        {/* Main Header Bar */}
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <button
            type="button"
            onClick={() => onSelectTab('submit')}
            className="flex cursor-pointer items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
          >
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border-2 border-amber-400 bg-gradient-to-br from-sky-500 to-teal-700 text-white shadow-sm">
              <ShieldCheck className="size-5" aria-hidden="true" />
            </div>
            <div>
              <div className="text-lg font-extrabold tracking-tight text-white">
                BarangayConnect
              </div>
              <div className="text-xs text-slate-300">
                Concern Reporting &amp; Geo-Monitoring
              </div>
            </div>
          </button>

          {/* Desktop Primary Nav */}
          <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isCurrent = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isCurrent ? 'page' : undefined}
                  onClick={() => handleNavClick(item.id)}
                  className={`relative inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-sm font-semibold transition-colors ${
                    isCurrent
                      ? 'bg-white/20 text-white ring-1 ring-white/25'
                      : 'text-slate-200 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="size-4" aria-hidden="true" />
                  <span>{item.label}</span>
                  {item.count ? (
                    <Badge className="ml-0.5 h-5 min-w-5 rounded-full bg-amber-400 px-1.5 text-[11px] font-bold text-slate-950">
                      {item.count}
                    </Badge>
                  ) : null}
                  {isCurrent && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-2.5 bottom-0 h-0.5 rounded-full bg-amber-400"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* User Controls + Mobile Sheet Trigger */}
          <div className="flex items-center gap-2">
            {currentUser ? (
              <div className="hidden items-center gap-2 sm:flex">
                <div className="flex items-center gap-2 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1.5 text-xs">
                  <div className="max-w-[140px]">
                    <div className="truncate font-bold text-white">
                      {currentUser.name}
                    </div>
                    <div className="text-[11px] text-slate-300">
                      {currentUser.role}
                    </div>
                  </div>
                  {currentUser.role === 'Resident' && (
                    <VerificationBadge status={currentUser.verificationStatus} />
                  )}
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={onLogout}
                  className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                >
                  <LogOut className="size-3.5" aria-hidden="true" />
                  Sign Out
                </Button>
              </div>
            ) : (
              <div className="hidden items-center gap-2 sm:flex">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => onOpenAuth('login')}
                  className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                >
                  <LogIn className="size-3.5" aria-hidden="true" />
                  Login
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => onOpenAuth('register')}
                  className="bg-amber-500 text-slate-950 hover:bg-amber-400"
                >
                  <Users className="size-3.5" aria-hidden="true" />
                  Register
                </Button>
              </div>
            )}

            {/* Mobile Drawer */}
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Open navigation menu"
                  className="border-white/25 bg-white/10 text-white hover:bg-white/20 lg:hidden"
                >
                  <Menu className="size-5" aria-hidden="true" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-72 sm:w-80">
                <SheetHeader>
                  <SheetTitle>BarangayConnect Navigation</SheetTitle>
                  <SheetDescription>
                    City of Cabuyao IHELP Protection Portal
                  </SheetDescription>
                </SheetHeader>
                <nav aria-label="Mobile" className="mt-4 flex flex-col gap-1.5">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const isCurrent = activeTab === item.id;
                    return (
                      <Button
                        key={item.id}
                        type="button"
                        variant={isCurrent ? 'default' : 'ghost'}
                        className="justify-between"
                        aria-current={isCurrent ? 'page' : undefined}
                        onClick={() => handleNavClick(item.id)}
                      >
                        <span className="flex items-center gap-2">
                          <Icon className="size-4" aria-hidden="true" />
                          {item.label}
                        </span>
                        {item.count ? (
                          <Badge variant="secondary">{item.count}</Badge>
                        ) : null}
                      </Button>
                    );
                  })}
                </nav>
                <div className="mt-6 border-t pt-4">
                  {currentUser ? (
                    <div className="space-y-3">
                      <div className="text-sm">
                        <div className="font-bold">{currentUser.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {currentUser.role} • {currentUser.barangay}
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full"
                        onClick={() => {
                          onLogout();
                          setMobileMenuOpen(false);
                        }}
                      >
                        <LogOut className="size-4" aria-hidden="true" />
                        Sign Out
                      </Button>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2">
                      <Button
                        type="button"
                        onClick={() => {
                          onOpenAuth('login');
                          setMobileMenuOpen(false);
                        }}
                      >
                        Sign In
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          onOpenAuth('register');
                          setMobileMenuOpen(false);
                        }}
                      >
                        Register Account
                      </Button>
                    </div>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      {/* Demo Switcher Toolbar (standalone UI testing) */}
      <div
        className="border-b bg-white/95 backdrop-blur-xs"
        role="region"
        aria-label="Demo role testing toolbar"
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-semibold text-muted-foreground">
              Demo Session Switcher:
            </span>
            {demoPresets.map((preset) => {
              const active = currentUser?.id === preset.id;
              return (
                <Button
                  key={preset.id}
                  type="button"
                  size="xs"
                  variant={active ? 'default' : 'outline'}
                  onClick={() => onSwitchDemoUser(preset.id)}
                >
                  {preset.label}
                </Button>
              );
            })}
            <Button
              type="button"
              size="xs"
              variant={!currentUser ? 'default' : 'outline'}
              onClick={onLogout}
            >
              Guest (Signed Out)
            </Button>
          </div>

          <div className="flex items-center gap-2">
            {!currentUser && (
              <Button
                type="button"
                size="xs"
                onClick={() => onOpenAuth('login')}
              >
                Open Sign In / Register
              </Button>
            )}
            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={onRequestResetDemo}
            >
              <RotateCcw className="size-3" aria-hidden="true" />
              Reset Seed Data
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
