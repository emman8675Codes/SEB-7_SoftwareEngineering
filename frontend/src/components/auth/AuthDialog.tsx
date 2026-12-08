import { useId, useRef, useState } from 'react';
import {
  AlertCircle,
  Eye,
  EyeOff,
  LogIn,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CABUYAO_BARANGAYS } from '@/data/cabuyaoData';
import type { ActorRole, UserAccount } from '@/types/domain';

interface AuthDialogProps {
  open: boolean;
  mode: 'login' | 'register';
  users: UserAccount[];
  onLoginSuccess: (user: UserAccount) => void;
  onRegisterSuccess: (user: UserAccount) => void;
  onQuickDemoLogin: (userId: string) => void;
  onOpenChange: (open: boolean) => void;
}

export function AuthDialog({
  open,
  mode: initialMode,
  users,
  onLoginSuccess,
  onRegisterSuccess,
  onQuickDemoLogin,
  onOpenChange,
}: AuthDialogProps) {
  const uid = useId();
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [showPassword, setShowPassword] = useState(false);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regContact, setRegContact] = useState('');
  const [regRole, setRegRole] = useState<ActorRole>('Resident');
  const [regBarangay, setRegBarangay] = useState('Brgy. Banay-banay');
  const [regAddress, setRegAddress] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [regErrors, setRegErrors] = useState<Record<string, string>>({});

  const firstLoginInputRef = useRef<HTMLInputElement | null>(null);
  const [prevOpenMode, setPrevOpenMode] = useState(`${open}-${initialMode}`);
  const currentOpenMode = `${open}-${initialMode}`;
  if (currentOpenMode !== prevOpenMode) {
    setPrevOpenMode(currentOpenMode);
    setMode(initialMode);
    setLoginError('');
    setRegErrors({});
  }

  function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    const emailClean = loginEmail.trim().toLowerCase();
    if (!emailClean || !loginPassword) {
      setLoginError('Please enter both your email address and password.');
      firstLoginInputRef.current?.focus();
      return;
    }

    const matched = users.find(
      (u) => u.email.toLowerCase() === emailClean && u.password === loginPassword
    );
    if (!matched) {
      setLoginError(
        'Invalid email or password. Try one of the demo accounts below or register a new account.'
      );
      return;
    }
    setLoginError('');
    onLoginSuccess(matched);
  }

  function validateRegisterFields() {
    const errs: Record<string, string> = {};
    if (!regName.trim() || regName.trim().length < 3) {
      errs.name = 'Enter your full name (at least 3 characters).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail.trim())) {
      errs.email = 'Enter a valid email address (e.g., name@cabuyao.ph).';
    } else if (
      users.some((u) => u.email.toLowerCase() === regEmail.trim().toLowerCase())
    ) {
      errs.email = 'An account with this email already exists.';
    }
    if (!/^09\d{2}[-\s]?\d{3}[-\s]?\d{4}$/.test(regContact.trim())) {
      errs.contact = 'Enter a valid PH mobile number (e.g., 0917-123-4567).';
    }
    if (!regAddress.trim() || regAddress.trim().length < 6) {
      errs.address = 'Enter your street, purok, or subdivision address in Cabuyao.';
    }
    if (regPassword.length < 8) {
      errs.password = 'Password must be at least 8 characters.';
    }
    if (regConfirm !== regPassword) {
      errs.confirm = 'Passwords do not match.';
    }
    return errs;
  }

  function handleRegisterSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errs = validateRegisterFields();
    if (Object.keys(errs).length > 0) {
      setRegErrors(errs);
      const firstKey = Object.keys(errs)[0];
      document.getElementById(`${uid}-reg-${firstKey}`)?.focus();
      return;
    }

    const now = new Date().toISOString();
    const newUser: UserAccount = {
      id: `usr-${Date.now()}`,
      name: regName.trim(),
      email: regEmail.trim().toLowerCase(),
      password: regPassword,
      contact: regContact.trim(),
      barangay: regBarangay,
      address: regAddress.trim(),
      role: regRole,
      verificationStatus: regRole === 'Resident' ? 'Pending' : 'Verified',
      verifiedAt: regRole === 'Resident' ? null : now,
      verifiedBy: regRole === 'Resident' ? null : 'Barangay Desk Onboarding',
      createdAt: now,
    };

    setRegErrors({});
    onRegisterSuccess(newUser);
  }

  function clearRegError(field: string) {
    if (regErrors[field]) {
      setRegErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">
            {mode === 'login'
              ? 'Sign In to BarangayConnect'
              : 'Register BarangayConnect Account'}
          </DialogTitle>
          <DialogDescription>
            City of Cabuyao • IHELP Protection Pillar Access Portal
          </DialogDescription>
        </DialogHeader>

        <Tabs
          value={mode}
          onValueChange={(v) => {
            setMode(v as 'login' | 'register');
            setLoginError('');
            setRegErrors({});
          }}
        >
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="login">
              <LogIn className="size-3.5" aria-hidden="true" />
              Sign In
            </TabsTrigger>
            <TabsTrigger value="register">
              <UserPlus className="size-3.5" aria-hidden="true" />
              Create Account
            </TabsTrigger>
          </TabsList>

          <TabsContent value="login" className="mt-4 space-y-4">
            <form className="space-y-4" onSubmit={handleLoginSubmit} noValidate>
              {loginError && (
                <Alert variant="destructive">
                  <AlertCircle className="size-4" aria-hidden="true" />
                  <AlertDescription>{loginError}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-1.5">
                <Label htmlFor={`${uid}-login-email`}>
                  Email Address <span className="text-destructive">*</span>
                </Label>
                <Input
                  ref={firstLoginInputRef}
                  id={`${uid}-login-email`}
                  name="email"
                  type="email"
                  autoComplete="username"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  value={loginEmail}
                  onChange={(e) => {
                    setLoginEmail(e.target.value);
                    if (loginError) setLoginError('');
                  }}
                  placeholder="juan.delacruz@cabuyao.ph"
                  className="h-10 text-base md:text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={`${uid}-login-pw`}>
                  Password <span className="text-destructive">*</span>
                </Label>
                <div className="flex gap-2">
                  <Input
                    id={`${uid}-login-pw`}
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={loginPassword}
                    onChange={(e) => {
                      setLoginPassword(e.target.value);
                      if (loginError) setLoginError('');
                    }}
                    placeholder="Enter password"
                    className="h-10 text-base md:text-sm"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="size-10 shrink-0"
                    aria-pressed={showPassword}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((s) => !s)}
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" aria-hidden="true" />
                    ) : (
                      <Eye className="size-4" aria-hidden="true" />
                    )}
                  </Button>
                </div>
              </div>

              <Button type="submit" className="h-10 w-full">
                <LogIn className="size-4" aria-hidden="true" />
                Sign In
              </Button>
            </form>

            <Separator />

            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-muted-foreground">
                Instant Demo Accounts (1-Click Sign In):
              </p>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onQuickDemoLogin('usr-res-verified')}
                >
                  <ShieldCheck className="size-3.5 text-emerald-700" aria-hidden="true" />
                  Verified Resident
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onQuickDemoLogin('usr-res-pending')}
                >
                  Pending Resident
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onQuickDemoLogin('usr-admin-1')}
                >
                  Barangay Admin
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onQuickDemoLogin('usr-staff-1')}
                >
                  Barangay Staff
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Demo credentials:{' '}
                <code className="mono rounded bg-muted px-1 py-0.5">
                  juan.delacruz@cabuyao.ph
                </code>{' '}
                /{' '}
                <code className="mono rounded bg-muted px-1 py-0.5">
                  Password123!
                </code>{' '}
                or{' '}
                <code className="mono rounded bg-muted px-1 py-0.5">
                  admin@barangayconnect.cabuyao.gov.ph
                </code>{' '}
                /{' '}
                <code className="mono rounded bg-muted px-1 py-0.5">
                  Admin123!
                </code>
              </p>
            </div>
          </TabsContent>

          <TabsContent value="register" className="mt-4">
            <form className="space-y-4" onSubmit={handleRegisterSubmit} noValidate>
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">
                  Account Role <span className="text-destructive">*</span>
                </legend>
                <RadioGroup
                  value={regRole}
                  onValueChange={(v) => setRegRole(v as ActorRole)}
                  className="grid grid-cols-1 gap-2 sm:grid-cols-3"
                >
                  {(['Resident', 'Barangay Staff', 'Barangay Admin'] as ActorRole[]).map(
                    (role) => (
                      <Label
                        key={role}
                        htmlFor={`${uid}-role-${role}`}
                        className="flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-semibold hover:bg-muted/50 has-data-[state=checked]:border-primary has-data-[state=checked]:bg-primary/5"
                      >
                        <RadioGroupItem value={role} id={`${uid}-role-${role}`} />
                        <span>{role}</span>
                      </Label>
                    )
                  )}
                </RadioGroup>
                {regRole === 'Resident' && (
                  <p className="text-xs text-muted-foreground">
                    New Resident accounts start with <strong>Pending</strong> status until verified by Barangay Admin.
                  </p>
                )}
              </fieldset>

              <div className="space-y-1.5">
                <Label htmlFor={`${uid}-reg-name`}>
                  Full Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id={`${uid}-reg-name`}
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  aria-invalid={Boolean(regErrors.name)}
                  aria-describedby={regErrors.name ? `${uid}-err-name` : undefined}
                  value={regName}
                  onChange={(e) => {
                    setRegName(e.target.value);
                    clearRegError('name');
                  }}
                  placeholder="e.g., Ana Marie Bautista"
                  className="h-10 text-base md:text-sm"
                />
                {regErrors.name && (
                  <p id={`${uid}-err-name`} className="flex items-center gap-1 text-xs font-medium text-destructive">
                    <AlertCircle className="size-3.5" aria-hidden="true" />
                    {regErrors.name}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor={`${uid}-reg-email`}>
                    Email Address <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id={`${uid}-reg-email`}
                    name="email"
                    type="email"
                    autoComplete="email"
                    autoCorrect="off"
                    autoCapitalize="none"
                    required
                    aria-invalid={Boolean(regErrors.email)}
                    aria-describedby={regErrors.email ? `${uid}-err-email` : undefined}
                    value={regEmail}
                    onChange={(e) => {
                      setRegEmail(e.target.value);
                      clearRegError('email');
                    }}
                    placeholder="ana.bautista@cabuyao.ph"
                    className="h-10 text-base md:text-sm"
                  />
                  {regErrors.email && (
                    <p id={`${uid}-err-email`} className="flex items-center gap-1 text-xs font-medium text-destructive">
                      <AlertCircle className="size-3.5" aria-hidden="true" />
                      {regErrors.email}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor={`${uid}-reg-contact`}>
                    Mobile Number <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id={`${uid}-reg-contact`}
                    name="contact"
                    type="tel"
                    autoComplete="tel"
                    required
                    aria-invalid={Boolean(regErrors.contact)}
                    aria-describedby={regErrors.contact ? `${uid}-err-contact` : undefined}
                    value={regContact}
                    onChange={(e) => {
                      setRegContact(e.target.value);
                      clearRegError('contact');
                    }}
                    placeholder="0917-123-4567"
                    className="h-10 text-base md:text-sm"
                  />
                  {regErrors.contact && (
                    <p id={`${uid}-err-contact`} className="flex items-center gap-1 text-xs font-medium text-destructive">
                      <AlertCircle className="size-3.5" aria-hidden="true" />
                      {regErrors.contact}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor={`${uid}-reg-brgy`}>
                    Cabuyao Barangay <span className="text-destructive">*</span>
                  </Label>
                  <Select value={regBarangay} onValueChange={setRegBarangay}>
                    <SelectTrigger id={`${uid}-reg-brgy`} className="h-10 w-full">
                      <SelectValue placeholder="Select Barangay" />
                    </SelectTrigger>
                    <SelectContent>
                      {CABUYAO_BARANGAYS.map((b) => (
                        <SelectItem key={b.id} value={b.name}>
                          {b.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor={`${uid}-reg-address`}>
                    Street / Subdivision <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id={`${uid}-reg-address`}
                    name="address"
                    type="text"
                    autoComplete="street-address"
                    required
                    aria-invalid={Boolean(regErrors.address)}
                    aria-describedby={regErrors.address ? `${uid}-err-address` : undefined}
                    value={regAddress}
                    onChange={(e) => {
                      setRegAddress(e.target.value);
                      clearRegError('address');
                    }}
                    placeholder="Blk 5 Lot 12 Katapatan Homes"
                    className="h-10 text-base md:text-sm"
                  />
                  {regErrors.address && (
                    <p id={`${uid}-err-address`} className="flex items-center gap-1 text-xs font-medium text-destructive">
                      <AlertCircle className="size-3.5" aria-hidden="true" />
                      {regErrors.address}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor={`${uid}-reg-password`}>
                    Password <span className="text-destructive">*</span>
                  </Label>
                  <span id={`${uid}-pw-hint`} className="block text-xs text-muted-foreground">
                    Minimum 8 characters
                  </span>
                  <Input
                    id={`${uid}-reg-password`}
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    aria-invalid={Boolean(regErrors.password)}
                    aria-describedby={
                      regErrors.password
                        ? `${uid}-pw-hint ${uid}-err-password`
                        : `${uid}-pw-hint`
                    }
                    value={regPassword}
                    onChange={(e) => {
                      setRegPassword(e.target.value);
                      clearRegError('password');
                    }}
                    className="h-10 text-base md:text-sm"
                  />
                  {regErrors.password && (
                    <p id={`${uid}-err-password`} className="flex items-center gap-1 text-xs font-medium text-destructive">
                      <AlertCircle className="size-3.5" aria-hidden="true" />
                      {regErrors.password}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor={`${uid}-reg-confirm`}>
                    Confirm Password <span className="text-destructive">*</span>
                  </Label>
                  <span className="block text-xs text-muted-foreground">
                    Re-enter password
                  </span>
                  <Input
                    id={`${uid}-reg-confirm`}
                    name="confirm"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    aria-invalid={Boolean(regErrors.confirm)}
                    aria-describedby={regErrors.confirm ? `${uid}-err-confirm` : undefined}
                    value={regConfirm}
                    onChange={(e) => {
                      setRegConfirm(e.target.value);
                      clearRegError('confirm');
                    }}
                    className="h-10 text-base md:text-sm"
                  />
                  {regErrors.confirm && (
                    <p id={`${uid}-err-confirm`} className="flex items-center gap-1 text-xs font-medium text-destructive">
                      <AlertCircle className="size-3.5" aria-hidden="true" />
                      {regErrors.confirm}
                    </p>
                  )}
                </div>
              </div>

              <Button type="submit" className="h-10 w-full bg-teal-700 hover:bg-teal-800">
                <UserPlus className="size-4" aria-hidden="true" />
                Create Account &amp; Sign In
              </Button>
            </form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
