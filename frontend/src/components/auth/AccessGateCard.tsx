import { Lock, ShieldAlert } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface AccessGateCardProps {
  variant: 'session-required' | 'access-denied';
  title: string;
  description: string;
  noticeTitle?: string;
  noticeText?: string;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onQuickDemoLogin: (userId: string) => void;
}

export function AccessGateCard({
  variant,
  title,
  description,
  noticeTitle,
  noticeText,
  onOpenAuth,
  onQuickDemoLogin,
}: AccessGateCardProps) {
  const isDenied = variant === 'access-denied';

  return (
    <Card className="mx-auto max-w-2xl">
      <CardHeader className="flex flex-row items-start gap-4">
        <div
          className={`flex size-12 shrink-0 items-center justify-center rounded-xl border ${
            isDenied
              ? 'border-amber-200 bg-amber-50 text-amber-800'
              : 'border-sky-200 bg-sky-50 text-primary'
          }`}
        >
          <Lock className="size-5" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <CardTitle className="text-xl font-bold">{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {noticeText && (
          <Alert className={isDenied ? 'border-red-200 bg-red-50 text-red-900' : 'border-sky-200 bg-sky-50 text-sky-950'}>
            <ShieldAlert className="size-4" aria-hidden="true" />
            {noticeTitle && <AlertTitle>{noticeTitle}</AlertTitle>}
            <AlertDescription>{noticeText}</AlertDescription>
          </Alert>
        )}

        <div className="flex flex-wrap gap-2">
          {isDenied ? (
            <>
              <Button type="button" onClick={() => onQuickDemoLogin('usr-admin-1')}>
                Switch to Demo Barangay Admin
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => onQuickDemoLogin('usr-staff-1')}
              >
                Switch to Demo Barangay Staff
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenAuth('login')}
              >
                Sign In Manually
              </Button>
            </>
          ) : (
            <>
              <Button type="button" onClick={() => onOpenAuth('login')}>
                Sign In to Continue
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => onOpenAuth('register')}
              >
                Register Resident Account
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => onQuickDemoLogin('usr-res-verified')}
              >
                Quick Demo: Verified Resident
              </Button>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
