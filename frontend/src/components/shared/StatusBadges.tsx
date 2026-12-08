import {
  Ban,
  CheckCircle2,
  Clock,
  Copy,
  Droplets,
  Eye,
  Hammer,
  Lightbulb,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Wrench,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { CONCERN_CATEGORIES } from '@/data/cabuyaoData';
import type {
  AuthenticityFlag,
  ConcernCategory,
  VerificationStatus,
  WorkflowStatus,
} from '@/types/domain';

export function StatusBadge({ status }: { status: WorkflowStatus | string }) {
  switch (status) {
    case 'Submitted':
      return (
        <Badge
          variant="outline"
          className="border-sky-300 bg-sky-50 text-sky-800 font-semibold"
        >
          <Clock aria-hidden="true" />
          Submitted
        </Badge>
      );
    case 'Under Review':
      return (
        <Badge
          variant="outline"
          className="border-amber-300 bg-amber-50 text-amber-900 font-semibold"
        >
          <Eye aria-hidden="true" />
          Under Review
        </Badge>
      );
    case 'In Progress':
      return (
        <Badge
          variant="outline"
          className="border-violet-300 bg-violet-50 text-violet-900 font-semibold"
        >
          <Wrench aria-hidden="true" />
          In Progress
        </Badge>
      );
    case 'Resolved':
      return (
        <Badge
          variant="outline"
          className="border-emerald-300 bg-emerald-50 text-emerald-800 font-semibold"
        >
          <CheckCircle2 aria-hidden="true" />
          Resolved
        </Badge>
      );
    case 'Closed':
      return (
        <Badge
          variant="outline"
          className="border-red-300 bg-red-50 text-red-800 font-semibold"
        >
          <XCircle aria-hidden="true" />
          Closed
        </Badge>
      );
    default:
      return <Badge variant="secondary">{status || 'Unknown'}</Badge>;
  }
}

export function AuthenticityBadge({
  authenticity,
}: {
  authenticity: AuthenticityFlag | string;
}) {
  switch (authenticity) {
    case 'Verified':
      return (
        <Badge
          variant="outline"
          className="border-emerald-300 bg-emerald-50 text-emerald-800 font-semibold"
        >
          <ShieldCheck aria-hidden="true" />
          Verified
        </Badge>
      );
    case 'Duplicate':
      return (
        <Badge
          variant="outline"
          className="border-orange-300 bg-orange-50 text-orange-900 font-semibold"
        >
          <Copy aria-hidden="true" />
          Duplicate
        </Badge>
      );
    case 'Invalid':
      return (
        <Badge
          variant="outline"
          className="border-red-300 bg-red-50 text-red-800 font-semibold"
        >
          <Ban aria-hidden="true" />
          Invalid
        </Badge>
      );
    default:
      return (
        <Badge
          variant="outline"
          className="border-yellow-300 bg-yellow-50 text-yellow-900 font-semibold"
        >
          <ShieldAlert aria-hidden="true" />
          Pending Review
        </Badge>
      );
  }
}

export function VerificationBadge({
  status,
}: {
  status: VerificationStatus | string;
}) {
  if (status === 'Verified') {
    return (
      <Badge
        variant="outline"
        className="border-emerald-300 bg-emerald-50 text-emerald-800 font-semibold"
      >
        <ShieldCheck aria-hidden="true" />
        Verified Resident
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className="border-yellow-300 bg-yellow-50 text-yellow-900 font-semibold"
    >
      <Clock aria-hidden="true" />
      Pending Verification
    </Badge>
  );
}

export function CategoryIcon({
  category,
  className = 'size-3.5',
}: {
  category: ConcernCategory | string;
  className?: string;
}) {
  switch (category) {
    case 'Infrastructure':
      return <Hammer className={className} aria-hidden="true" />;
    case 'Flooding':
      return <Droplets className={className} aria-hidden="true" />;
    case 'Garbage':
      return <Trash2 className={className} aria-hidden="true" />;
    case 'Streetlight':
      return <Lightbulb className={className} aria-hidden="true" />;
    case 'Peace and Order':
      return <Shield className={className} aria-hidden="true" />;
    default:
      return <Hammer className={className} aria-hidden="true" />;
  }
}

export function CategoryBadge({
  category,
}: {
  category: ConcernCategory | string;
}) {
  const cat = CONCERN_CATEGORIES.find((c) => c.id === category);
  return (
    <Badge
      variant="outline"
      className="font-semibold"
      style={
        cat
          ? {
              backgroundColor: cat.bg,
              color: cat.color,
              borderColor: `${cat.color}44`,
            }
          : undefined
      }
    >
      <CategoryIcon category={category} className="size-3" />
      {category}
    </Badge>
  );
}
