import { useId, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  MapPin,
  Printer,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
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
  DialogDescription,
  DialogFooter,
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
import { AccessGateCard } from '@/components/auth/AccessGateCard';
import CabuyaoMap from '@/components/map/CabuyaoMap';
import {
  AuthenticityBadge,
  CategoryBadge,
  StatusBadge,
} from '@/components/shared/StatusBadges';
import {
  ALL_STATUSES,
  AUTHENTICITY_FLAGS,
  CABUYAO_BARANGAYS,
  CONCERN_CATEGORIES,
} from '@/data/cabuyaoData';
import {
  exportConcernsCsv,
  formatDateShort,
  formatDateTime,
  formatMonthLabel,
  getResolutionHours,
} from '@/services/localStoreService';
import type { ConcernRecord, ReportType, UserAccount } from '@/types/domain';

const AUTH_COLORS: Record<string, string> = {
  Verified: '#16a34a',
  Duplicate: '#ea580c',
  Invalid: '#dc2626',
  'Pending Review': '#ca8a04',
};

const REPORT_TYPES: ReportType[] = [
  'Comprehensive Overview',
  'Authenticity & Validity Audit',
  'Resolution Time & Trends',
  'Barangay Hotspot Summary',
];

interface AdminAnalyticsViewProps {
  currentUser: UserAccount | null;
  concerns: ConcernRecord[];
  users: UserAccount[];
  onQuickDemoLogin: (userId: string) => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
}

export function AdminAnalyticsView({
  currentUser,
  concerns,
  users,
  onQuickDemoLogin,
  onOpenAuth,
}: AdminAnalyticsViewProps) {
  const uid = useId();
  const [reportType, setReportType] = useState<ReportType>('Comprehensive Overview');
  const [areaFilter, setAreaFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [trendGranularity, setTrendGranularity] = useState<'monthly' | 'daily'>(
    'monthly'
  );
  const [activeSubTab, setActiveSubTab] = useState<
    'analysis' | 'authenticity' | 'hotspots'
  >('analysis');
  const [selectedHotspotBrgy, setSelectedHotspotBrgy] = useState<string | null>(
    null
  );
  const [selectedMarker, setSelectedMarker] = useState<ConcernRecord | null>(
    null
  );
  const [exportNote, setExportNote] = useState('');
  const [printPreviewOpen, setPrintPreviewOpen] = useState(false);
  const [printGeneratedAt, setPrintGeneratedAt] = useState('');

  const isStaffOrAdmin = Boolean(
    currentUser &&
      (currentUser.role === 'Barangay Admin' || currentUser.role === 'Barangay Staff')
  );

  // Sequence Diagram Fig. 7 step 3: Filter by date range, area (barangay), and category
  const filteredConcerns = useMemo(() => {
    return concerns.filter((c) => {
      if (areaFilter !== 'All' && c.location?.barangay !== areaFilter) {
        return false;
      }
      if (categoryFilter !== 'All' && c.category !== categoryFilter) {
        return false;
      }
      const day = c.createdAt.slice(0, 10);
      if (dateFrom && day < dateFrom) return false;
      if (dateTo && day > dateTo) return false;
      return true;
    });
  }, [concerns, areaFilter, categoryFilter, dateFrom, dateTo]);

  const kpis = useMemo(() => {
    const total = filteredConcerns.length;
    const verified = filteredConcerns.filter(
      (c) => c.authenticity === 'Verified'
    ).length;
    const duplicate = filteredConcerns.filter(
      (c) => c.authenticity === 'Duplicate'
    ).length;
    const invalid = filteredConcerns.filter(
      (c) => c.authenticity === 'Invalid'
    ).length;
    const pendingReview = filteredConcerns.filter(
      (c) => c.authenticity === 'Pending Review'
    ).length;
    const resolved = filteredConcerns.filter(
      (c) => c.status === 'Resolved'
    ).length;

    const resolutionHoursList = filteredConcerns
      .map((c) => getResolutionHours(c))
      .filter((h): h is number => h !== null);

    const avgResolutionHours = resolutionHoursList.length
      ? Number(
          (
            resolutionHoursList.reduce((acc, v) => acc + v, 0) /
            resolutionHoursList.length
          ).toFixed(1)
        )
      : null;

    const verificationRate = total ? Math.round((verified / total) * 100) : 0;
    const validClosedDenom = verified || total;
    const resolutionRate = validClosedDenom
      ? Math.round((resolved / validClosedDenom) * 100)
      : 0;

    return {
      total,
      verified,
      duplicate,
      invalid,
      pendingReview,
      flaggedTotal: duplicate + invalid,
      resolved,
      avgResolutionHours,
      verificationRate,
      resolutionRate,
    };
  }, [filteredConcerns]);

  const categoryChartData = useMemo(() => {
    return CONCERN_CATEGORIES.map((cat) => {
      const items = filteredConcerns.filter((c) => c.category === cat.id);
      const resolvedItems = items.filter((c) => c.status === 'Resolved');
      const hours = resolvedItems
        .map((c) => getResolutionHours(c))
        .filter((h): h is number => h !== null);
      const avgHrs = hours.length
        ? Number((hours.reduce((a, b) => a + b, 0) / hours.length).toFixed(1))
        : 0;
      return {
        category: cat.label,
        total: items.length,
        resolved: resolvedItems.length,
        active: items.filter(
          (c) => c.status !== 'Resolved' && c.status !== 'Closed'
        ).length,
        avgHours: avgHrs,
        color: cat.color,
      };
    });
  }, [filteredConcerns]);

  const statusChartData = useMemo(() => {
    return ALL_STATUSES.map((st) => ({
      status: st,
      count: filteredConcerns.filter((c) => c.status === st).length,
    }));
  }, [filteredConcerns]);

  const authenticityChartData = useMemo(() => {
    return AUTHENTICITY_FLAGS.map((flag) => ({
      name: flag,
      value: filteredConcerns.filter((c) => c.authenticity === flag).length,
      color: AUTH_COLORS[flag] || '#64748b',
    })).filter((d) => d.value > 0);
  }, [filteredConcerns]);

  // Monthly & Daily trends (Sequence Diagram Fig. 7 step 9)
  const trendChartData = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        label: string;
        submitted: number;
        resolved: number;
        flagged: number;
      }
    >();
    for (const c of filteredConcerns) {
      const key =
        trendGranularity === 'monthly'
          ? c.createdAt.slice(0, 7)
          : c.createdAt.slice(0, 10);
      if (!map.has(key)) {
        map.set(key, {
          key,
          label:
            trendGranularity === 'monthly'
              ? formatMonthLabel(key)
              : formatDateShort(c.createdAt),
          submitted: 0,
          resolved: 0,
          flagged: 0,
        });
      }
      const entry = map.get(key)!;
      entry.submitted += 1;
      if (c.status === 'Resolved') entry.resolved += 1;
      if (c.authenticity === 'Duplicate' || c.authenticity === 'Invalid') {
        entry.flagged += 1;
      }
    }
    return Array.from(map.values()).sort((a, b) => a.key.localeCompare(b.key));
  }, [filteredConcerns, trendGranularity]);

  const barangayHotspots = useMemo(() => {
    const map = new Map<
      string,
      {
        barangay: string;
        total: number;
        verified: number;
        resolved: number;
        flagged: number;
        items: ConcernRecord[];
      }
    >();
    for (const c of filteredConcerns) {
      const brgy = c.location?.barangay || 'Unknown';
      if (!map.has(brgy)) {
        map.set(brgy, {
          barangay: brgy,
          total: 0,
          verified: 0,
          resolved: 0,
          flagged: 0,
          items: [],
        });
      }
      const bucket = map.get(brgy)!;
      bucket.total += 1;
      if (c.authenticity === 'Verified') bucket.verified += 1;
      if (c.status === 'Resolved') bucket.resolved += 1;
      if (c.authenticity === 'Duplicate' || c.authenticity === 'Invalid') {
        bucket.flagged += 1;
      }
      bucket.items.push(c);
    }
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [filteredConcerns]);

  const flaggedConcerns = useMemo(
    () =>
      filteredConcerns.filter(
        (c) => c.authenticity === 'Duplicate' || c.authenticity === 'Invalid'
      ),
    [filteredConcerns]
  );

  // Sequence Diagram Fig. 7 steps 4-5: [Not an admin]: Access denied
  if (!isStaffOrAdmin) {
    return (
      <AccessGateCard
        variant="access-denied"
        title="Access Denied — Admin Permission Required"
        description="Data Analysis, Hotspot Mapping, and Authenticity Reports are restricted to Barangay Admin and Staff."
        noticeTitle="Sequence Diagram Permission Check (Fig. 7)"
        noticeText="The Web Server verifies admin permissions before requesting summary counts, resolution trends, authenticity counts, and hotspot coordinates from the Report Generator."
        onOpenAuth={onOpenAuth}
        onQuickDemoLogin={onQuickDemoLogin}
      />
    );
  }

  function handleDownloadCsv() {
    exportConcernsCsv({
      concerns: filteredConcerns,
      users,
      reportType,
      areaFilter,
      dateFrom,
      dateTo,
    });
    setExportNote(
      `Downloaded ${filteredConcerns.length} records (${reportType}) as CSV.`
    );
    setTimeout(() => setExportNote(''), 4000);
  }

  const displayedMarkers = selectedHotspotBrgy
    ? filteredConcerns.filter(
        (c) => c.location?.barangay === selectedHotspotBrgy
      )
    : filteredConcerns;

  return (
    <div className="space-y-5">
      {/* Report Request Filter Bar & Printable/CSV Export (Sequence Diagram Fig. 7) */}
      <Card className="no-print">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4">
          <div>
            <CardTitle className="text-2xl font-extrabold">
              Data Analysis &amp; Authenticity Reports
            </CardTitle>
            <CardDescription>
              Filter by report type, date range, Cabuyao area/barangay, and category; inspect analytics and authenticity counts; or download a printable report.
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setPrintGeneratedAt(formatDateTime(new Date().toISOString()));
                setPrintPreviewOpen(true);
              }}
              disabled={filteredConcerns.length === 0}
            >
              <Printer className="size-4" aria-hidden="true" />
              Printable Report
            </Button>
            <Button
              type="button"
              className="bg-teal-700 hover:bg-teal-800"
              onClick={handleDownloadCsv}
              disabled={filteredConcerns.length === 0}
            >
              <Download className="size-4" aria-hidden="true" />
              Download CSV (.csv)
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {exportNote && (
            <Alert className="border-emerald-300 bg-emerald-50 text-emerald-900" role="status">
              <CheckCircle2 className="size-4 text-emerald-700" aria-hidden="true" />
              <AlertDescription>{exportNote}</AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="space-y-1.5">
              <Label htmlFor={`${uid}-report-type`}>Report Type</Label>
              <Select
                value={reportType}
                onValueChange={(v) => {
                  const next = v as ReportType;
                  setReportType(next);
                  if (next === 'Authenticity & Validity Audit') {
                    setActiveSubTab('authenticity');
                  } else if (next === 'Barangay Hotspot Summary') {
                    setActiveSubTab('hotspots');
                  } else {
                    setActiveSubTab('analysis');
                  }
                }}
              >
                <SelectTrigger id={`${uid}-report-type`} className="h-9 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {REPORT_TYPES.map((rt) => (
                    <SelectItem key={rt} value={rt}>
                      {rt}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${uid}-area-filter`}>Area / Barangay</Label>
              <Select value={areaFilter} onValueChange={setAreaFilter}>
                <SelectTrigger id={`${uid}-area-filter`} className="h-9 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All Cabuyao Barangays</SelectItem>
                  {CABUYAO_BARANGAYS.map((b) => (
                    <SelectItem key={b.id} value={b.name}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${uid}-cat-filter`}>Category Filter</Label>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger id={`${uid}-cat-filter`} className="h-9 w-full">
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
              <Label htmlFor={`${uid}-rep-from`}>Date From</Label>
              <Input
                id={`${uid}-rep-from`}
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="h-9"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${uid}-rep-to`}>Date To</Label>
              <Input
                id={`${uid}-rep-to`}
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="h-9"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-muted-foreground">
              Quick Date Presets:
            </span>
            <Button
              type="button"
              size="xs"
              variant={!dateFrom && !dateTo ? 'default' : 'outline'}
              onClick={() => {
                setDateFrom('');
                setDateTo('');
              }}
            >
              All Time
            </Button>
            <Button
              type="button"
              size="xs"
              variant={
                dateFrom === '2026-11-01' && dateTo === '2026-11-30'
                  ? 'default'
                  : 'outline'
              }
              onClick={() => {
                setDateFrom('2026-11-01');
                setDateTo('2026-11-30');
              }}
            >
              November 2026
            </Button>
            <Button
              type="button"
              size="xs"
              variant={
                dateFrom === '2026-12-01' && dateTo === '2026-12-31'
                  ? 'default'
                  : 'outline'
              }
              onClick={() => {
                setDateFrom('2026-12-01');
                setDateTo('2026-12-31');
              }}
            >
              December 2026
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Summary KPI Cards */}
      <section
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5"
        aria-label="Key report metrics"
      >
        <Card>
          <CardHeader className="pb-1">
            <CardDescription className="flex items-center justify-between text-xs font-bold uppercase tracking-wider">
              <span>Total Reports</span>
              <TrendingUp className="size-4 text-primary" aria-hidden="true" />
            </CardDescription>
            <CardTitle className="mono text-3xl font-extrabold">
              {kpis.total}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {areaFilter === 'All' ? 'All 18 Cabuyao Barangays' : areaFilter}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-1">
            <CardDescription className="flex items-center justify-between text-xs font-bold uppercase tracking-wider">
              <span>Verified Authentic</span>
              <ShieldCheck className="size-4 text-emerald-600" aria-hidden="true" />
            </CardDescription>
            <CardTitle className="mono text-3xl font-extrabold">
              {kpis.verified}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {kpis.verificationRate}% authenticity verification rate
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-1">
            <CardDescription className="flex items-center justify-between text-xs font-bold uppercase tracking-wider">
              <span>Flagged (Dup / Invalid)</span>
              <ShieldAlert className="size-4 text-red-600" aria-hidden="true" />
            </CardDescription>
            <CardTitle className="mono text-3xl font-extrabold">
              {kpis.flaggedTotal}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {kpis.duplicate} Duplicate • {kpis.invalid} Invalid
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-1">
            <CardDescription className="flex items-center justify-between text-xs font-bold uppercase tracking-wider">
              <span>Resolved Concerns</span>
              <CheckCircle2 className="size-4 text-teal-700" aria-hidden="true" />
            </CardDescription>
            <CardTitle className="mono text-3xl font-extrabold">
              {kpis.resolved}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {kpis.resolutionRate}% of verified reports resolved
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-1">
            <CardDescription className="flex items-center justify-between text-xs font-bold uppercase tracking-wider">
              <span>Avg Resolution Time</span>
              <Clock className="size-4 text-violet-700" aria-hidden="true" />
            </CardDescription>
            <CardTitle className="mono text-3xl font-extrabold">
              {kpis.avgResolutionHours !== null
                ? `${kpis.avgResolutionHours} hrs`
                : '—'}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Submission to Resolved turnaround
          </CardContent>
        </Card>
      </section>

      {/* Main Analytics Tabs: Data Analysis | Authenticity Report | Hotspot Map */}
      <Tabs
        value={activeSubTab}
        onValueChange={(v) =>
          setActiveSubTab(v as 'analysis' | 'authenticity' | 'hotspots')
        }
      >
        <TabsList className="no-print">
          <TabsTrigger value="analysis">
            <BarChart3 className="size-4" aria-hidden="true" />
            Data Analysis &amp; Trends
          </TabsTrigger>
          <TabsTrigger value="authenticity">
            <ShieldCheck className="size-4" aria-hidden="true" />
            Authenticity Report
          </TabsTrigger>
          <TabsTrigger value="hotspots">
            <MapPin className="size-4" aria-hidden="true" />
            Cabuyao Hotspot Map
          </TabsTrigger>
        </TabsList>

        <TabsContent value="analysis" className="mt-4 space-y-5">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-bold">
                  Concerns by Category (Total vs. Resolved)
                </CardTitle>
                <CardDescription>
                  Count of concerns across all 5 community categories.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={categoryChartData}
                      margin={{ top: 10, right: 12, left: -12, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#334155' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#334155' }} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Bar
                        dataKey="total"
                        name="Total Reported"
                        fill="#0c3b6e"
                        radius={[4, 4, 0, 0]}
                      />
                      <Bar
                        dataKey="resolved"
                        name="Resolved"
                        fill="#0f766e"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2">
                <div>
                  <CardTitle className="text-base font-bold">
                    {trendGranularity === 'monthly'
                      ? 'Monthly Submission & Resolution Trends'
                      : 'Daily Submission & Resolution Trends'}
                  </CardTitle>
                  <CardDescription>
                    Submitted, resolved, and duplicate/invalid trends over time.
                  </CardDescription>
                </div>
                <div className="flex gap-1">
                  <Button
                    type="button"
                    size="xs"
                    variant={trendGranularity === 'monthly' ? 'default' : 'outline'}
                    onClick={() => setTrendGranularity('monthly')}
                  >
                    Monthly
                  </Button>
                  <Button
                    type="button"
                    size="xs"
                    variant={trendGranularity === 'daily' ? 'default' : 'outline'}
                    onClick={() => setTrendGranularity('daily')}
                  >
                    Daily
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="h-72 w-full">
                  {trendChartData.length === 0 ? (
                    <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                      No timeline data in selected range.
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={trendChartData}
                        margin={{ top: 10, right: 12, left: -12, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#334155' }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#334155' }} />
                        <Tooltip />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <Area
                          type="monotone"
                          dataKey="submitted"
                          name="Submitted"
                          stroke="#0c3b6e"
                          fill="#93c5fd"
                          fillOpacity={0.45}
                        />
                        <Area
                          type="monotone"
                          dataKey="resolved"
                          name="Resolved"
                          stroke="#0f766e"
                          fill="#5eead4"
                          fillOpacity={0.45}
                        />
                        <Area
                          type="monotone"
                          dataKey="flagged"
                          name="Dup / Invalid"
                          stroke="#dc2626"
                          fill="#fca5a5"
                          fillOpacity={0.45}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-bold">
                  Workflow Status Distribution
                </CardTitle>
                <CardDescription>
                  Current counts across Submitted, Under Review, In Progress, Resolved, and Closed.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={statusChartData}
                      margin={{ top: 10, right: 12, left: -12, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="status" tick={{ fontSize: 11, fill: '#334155' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#334155' }} />
                      <Tooltip />
                      <Bar dataKey="count" name="Concerns" fill="#0284c7" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base font-bold">
                  Average Resolution Hours by Category
                </CardTitle>
                <CardDescription>
                  Mean turnaround time from submission to Resolved status.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={categoryChartData}
                      margin={{ top: 10, right: 12, left: -10, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#334155' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#334155' }} unit="h" />
                      <Tooltip />
                      <Bar
                        dataKey="avgHours"
                        name="Avg Resolution Hours"
                        fill="#7c3aed"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="authenticity" className="mt-4 space-y-5">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle className="text-base font-bold">
                  Authenticity Flag Breakdown
                </CardTitle>
                <CardDescription>
                  Verified authentic concerns vs. Duplicate, Invalid, and Pending Review items.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-72 w-full">
                  {authenticityChartData.length === 0 ? (
                    <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                      No records in selected range.
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={authenticityChartData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={56}
                          outerRadius={90}
                          paddingAngle={3}
                          label={({ name, value }) => `${name}: ${value}`}
                        >
                          {authenticityChartData.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-7">
              <CardHeader>
                <CardTitle className="text-base font-bold">
                  Flagged Duplicate &amp; Invalid Concerns Audit ({flaggedConcerns.length})
                </CardTitle>
                <CardDescription>
                  Closed reports recorded with verification remarks and closure reasons.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Reference #</TableHead>
                      <TableHead>Barangay</TableHead>
                      <TableHead>Flag</TableHead>
                      <TableHead>Closure Reason</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {flaggedConcerns.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={4}
                          className="py-8 text-center text-sm text-muted-foreground"
                        >
                          No duplicate or invalid reports in the current filter scope.
                        </TableCell>
                      </TableRow>
                    ) : (
                      flaggedConcerns.map((c) => (
                        <TableRow key={c.id}>
                          <TableCell className="mono font-bold text-primary">
                            {c.referenceNumber}
                          </TableCell>
                          <TableCell>{c.location?.barangay}</TableCell>
                          <TableCell>
                            <AuthenticityBadge authenticity={c.authenticity} />
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {c.closureReason || c.remarks}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="hotspots" className="mt-4">
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base font-bold">
                  Interactive Cabuyao Hotspot Map &amp; Area Directory
                </CardTitle>
                <CardDescription>
                  Click any Cabuyao Barangay row or map marker to inspect tagged incidents and coordinates.
                </CardDescription>
              </div>
              {selectedHotspotBrgy && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setSelectedHotspotBrgy(null);
                    setSelectedMarker(null);
                  }}
                >
                  Show All Barangays ({filteredConcerns.length})
                </Button>
              )}
            </CardHeader>

            <CardContent className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-7">
                <CabuyaoMap
                  mode="analytics"
                  concerns={filteredConcerns}
                  highlightedBarangay={selectedHotspotBrgy}
                  selectedConcernId={selectedMarker?.id || null}
                  onSelectConcern={(c) => {
                    setSelectedMarker(c);
                    setSelectedHotspotBrgy(c.location?.barangay || null);
                  }}
                  height={400}
                />

                {selectedMarker && (
                  <div className="space-y-1.5 rounded-xl border bg-muted/35 p-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="mono font-bold text-primary">
                        {selectedMarker.referenceNumber}
                      </span>
                      <CategoryBadge category={selectedMarker.category} />
                      <StatusBadge status={selectedMarker.status} />
                      <AuthenticityBadge authenticity={selectedMarker.authenticity} />
                    </div>
                    <p className="text-sm">{selectedMarker.description}</p>
                    <div className="mono text-xs text-muted-foreground">
                      {selectedMarker.location?.barangay} •{' '}
                      {selectedMarker.location?.lat?.toFixed(5)},{' '}
                      {selectedMarker.location?.lng?.toFixed(5)}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-4 lg:col-span-5">
                <div className="overflow-hidden rounded-xl border">
                  <div className="border-b bg-muted/40 px-3.5 py-2.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Barangay Area Summary ({barangayHotspots.length} Areas)
                  </div>
                  <div className="max-h-56 overflow-y-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Barangay</TableHead>
                          <TableHead>Total</TableHead>
                          <TableHead>Verified</TableHead>
                          <TableHead>Resolved</TableHead>
                          <TableHead>Dup/Inv</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {barangayHotspots.map((area) => {
                          const active = selectedHotspotBrgy === area.barangay;
                          return (
                            <TableRow
                              key={area.barangay}
                              onClick={() => {
                                setSelectedHotspotBrgy(
                                  active ? null : area.barangay
                                );
                                setSelectedMarker(null);
                              }}
                              className={`cursor-pointer ${
                                active ? 'bg-primary/5' : ''
                              }`}
                            >
                              <TableCell className="font-semibold">
                                {area.barangay}
                              </TableCell>
                              <TableCell className="mono font-bold">
                                {area.total}
                              </TableCell>
                              <TableCell className="mono">{area.verified}</TableCell>
                              <TableCell className="mono">{area.resolved}</TableCell>
                              <TableCell className="mono">{area.flagged}</TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                </div>

                <div className="overflow-hidden rounded-xl border">
                  <div className="border-b bg-muted/40 px-3.5 py-2.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Hotspot Marker List ({displayedMarkers.length})
                  </div>
                  <div className="max-h-60 divide-y overflow-y-auto">
                    {displayedMarkers.map((c) => {
                      const isSel = selectedMarker?.id === c.id;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setSelectedMarker(c);
                            setSelectedHotspotBrgy(c.location?.barangay || null);
                          }}
                          className={`flex w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-muted/40 ${
                            isSel ? 'bg-primary/5' : 'bg-background'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <MapPin
                                className="size-3.5 shrink-0 text-red-600"
                                aria-hidden="true"
                              />
                              <span className="mono text-xs font-bold">
                                {c.referenceNumber}
                              </span>
                              <span className="text-xs font-semibold">
                                {c.location?.barangay}
                              </span>
                            </div>
                            <div className="mono mt-0.5 text-[11px] text-muted-foreground">
                              {c.category} • {c.location?.lat?.toFixed(5)},{' '}
                              {c.location?.lng?.toFixed(5)}
                            </div>
                          </div>
                          <StatusBadge status={c.status} />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Printable Report Modal (Sequence Diagram Fig. 7 Opt: Download / Print Report) */}
      <Dialog open={printPreviewOpen} onOpenChange={setPrintPreviewOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              BarangayConnect Printable Summary Report — {reportType}
            </DialogTitle>
            <DialogDescription>
              City of Cabuyao • IHELP Protection Pillar • Generated{' '}
              {printGeneratedAt || '—'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 rounded-lg border bg-muted/30 p-3 sm:grid-cols-4">
              <div>
                <div className="text-xs text-muted-foreground">Area Scope</div>
                <div className="font-semibold">
                  {areaFilter === 'All' ? 'All Barangays' : areaFilter}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Total Concerns</div>
                <div className="mono font-bold">{kpis.total}</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Verified / Flagged</div>
                <div className="mono font-bold">
                  {kpis.verified} / {kpis.flaggedTotal}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Avg Resolution</div>
                <div className="mono font-bold">
                  {kpis.avgResolutionHours !== null
                    ? `${kpis.avgResolutionHours} hrs`
                    : '—'}
                </div>
              </div>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ref #</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Barangay</TableHead>
                  <TableHead>Authenticity</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredConcerns.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="mono font-semibold">
                      {c.referenceNumber}
                    </TableCell>
                    <TableCell>{c.category}</TableCell>
                    <TableCell>{c.location?.barangay}</TableCell>
                    <TableCell>{c.authenticity}</TableCell>
                    <TableCell>{c.status}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <DialogFooter className="no-print">
            <Button
              type="button"
              variant="outline"
              onClick={handleDownloadCsv}
            >
              <Download className="size-4" aria-hidden="true" />
              Save CSV File
            </Button>
            <Button type="button" onClick={() => window.print()}>
              <Printer className="size-4" aria-hidden="true" />
              Print / Save as PDF
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
