import { useId, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Check,
  CheckCircle2,
  ClipboardCopy,
  ImagePlus,
  Search,
  Send,
  ShieldAlert,
  Trash2,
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
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { AccessGateCard } from '@/components/auth/AccessGateCard';
import CabuyaoMap from '@/components/map/CabuyaoMap';
import {
  CategoryBadge,
  CategoryIcon,
  StatusBadge,
  VerificationBadge,
} from '@/components/shared/StatusBadges';
import { CABUYAO_BARANGAYS, CONCERN_CATEGORIES } from '@/data/cabuyaoData';
import {
  compressImageFile,
  createSampleUploadPhoto,
  formatDateTime,
} from '@/services/localStoreService';
import type {
  ConcernCategory,
  ConcernRecord,
  GeoLocation,
  UserAccount,
} from '@/types/domain';

interface SubmitConcernInput {
  category: ConcernCategory;
  description: string;
  photoDataUrl: string;
  photoName: string;
  location: GeoLocation;
}

interface SubmitConcernViewProps {
  currentUser: UserAccount | null;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onQuickDemoLogin: (userId: string) => void;
  onSubmitConcern: (payload: SubmitConcernInput) => ConcernRecord;
  onTrackReference: (refNum: string) => void;
}

export function SubmitConcernView({
  currentUser,
  onOpenAuth,
  onQuickDemoLogin,
  onSubmitConcern,
  onTrackReference,
}: SubmitConcernViewProps) {
  const uid = useId();
  const [category, setCategory] = useState<ConcernCategory | ''>('');
  const [description, setDescription] = useState('');
  const [landmark, setLandmark] = useState('');
  const [location, setLocation] = useState<GeoLocation | null>(null);
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [photoName, setPhotoName] = useState('');
  const [photoLoading, setPhotoLoading] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState<ConcernRecord | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);

  const categoryRef = useRef<HTMLButtonElement | null>(null);
  const descriptionRef = useRef<HTMLTextAreaElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const mapSectionRef = useRef<HTMLDivElement | null>(null);

  // Sequence Diagram Fig. 5 steps 3-5: Check resident login session before showing form
  if (!currentUser) {
    return (
      <AccessGateCard
        variant="session-required"
        title="Session Required to Submit a Concern"
        description="Per the BarangayConnect Submit a Concern sequence, please sign in or register an account before accessing the reporting form and interactive Cabuyao map."
        noticeTitle="Why login is validated first"
        noticeText="Linking each report to your Resident account lets Barangay Staff verify authenticity, attach your contact profile, and generate a unique BC-2026-XXXX tracking reference number."
        onOpenAuth={onOpenAuth}
        onQuickDemoLogin={onQuickDemoLogin}
      />
    );
  }

  function clearError(field: string) {
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  }

  function validateAll(): Record<string, string> {
    const nextErrors: Record<string, string> = {};
    if (!category) {
      nextErrors.category = 'Please select a concern category.';
    }
    const descTrimmed = description.trim();
    if (!descTrimmed) {
      nextErrors.description = 'Please enter a clear description of the community concern.';
    } else if (descTrimmed.length < 15) {
      nextErrors.description = `Description must be at least 15 characters (currently ${descTrimmed.length}).`;
    }
    if (!photoDataUrl) {
      nextErrors.photo =
        'Please upload photo evidence (or click "Attach Sample Field Photo" for demo testing).';
    }
    if (
      !location ||
      typeof location.lat !== 'number' ||
      typeof location.lng !== 'number'
    ) {
      nextErrors.location =
        'Please click on the Cabuyao map to drop a location pin capturing latitude and longitude.';
    }
    return nextErrors;
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoLoading(true);
    try {
      const compressed = await compressImageFile(file);
      setPhotoDataUrl(compressed);
      setPhotoName(file.name);
      clearError('photo');
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to process image file.';
      setErrors((prev) => ({ ...prev, photo: message }));
    } finally {
      setPhotoLoading(false);
    }
  }

  function handleAttachSamplePhoto() {
    const chosenCategory = category || 'Infrastructure';
    const chosenBrgy =
      location?.barangay || currentUser?.barangay || 'Brgy. Banay-banay';
    const sampleUrl = createSampleUploadPhoto(chosenCategory, chosenBrgy);
    setPhotoDataUrl(sampleUrl);
    setPhotoName(
      `sample-${chosenCategory.toLowerCase().replace(/\s+/g, '-')}-evidence.svg`
    );
    clearError('photo');
  }

  function handleMapPinSelect(loc: GeoLocation) {
    setLocation(loc);
    if (!landmark.trim() && loc.landmark) {
      setLandmark(loc.landmark);
    }
    clearError('location');
  }

  function handleBarangaySelectChange(brgyName: string) {
    const found = CABUYAO_BARANGAYS.find((b) => b.name === brgyName);
    if (!found) return;
    setLocation({
      lat: found.lat,
      lng: found.lng,
      barangay: found.name,
      landmark: landmark.trim() || `${found.name} (${found.zone})`,
    });
    clearError('location');
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitAttempted(true);
    const nextErrors = validateAll();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      if (nextErrors.category) {
        categoryRef.current?.focus();
      } else if (nextErrors.description) {
        descriptionRef.current?.focus();
      } else if (nextErrors.photo) {
        photoInputRef.current?.focus();
      } else if (nextErrors.location) {
        mapSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    if (!category || !location) return;

    const created = onSubmitConcern({
      category,
      description: description.trim(),
      photoDataUrl,
      photoName: photoName || 'concern-evidence.jpg',
      location: {
        lat: location.lat,
        lng: location.lng,
        barangay: location.barangay,
        landmark: landmark.trim() || location.landmark || location.barangay,
      },
    });

    setSubmittedRecord(created);
    setErrors({});
    setSubmitAttempted(false);
    setCopiedRef(false);
  }

  function handleResetFormForAnother() {
    setSubmittedRecord(null);
    setCategory('');
    setDescription('');
    setLandmark('');
    setLocation(null);
    setPhotoDataUrl('');
    setPhotoName('');
    setErrors({});
    setSubmitAttempted(false);
  }

  async function handleCopyReference() {
    if (!submittedRecord?.referenceNumber) return;
    try {
      await navigator.clipboard.writeText(submittedRecord.referenceNumber);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 2500);
    } catch {
      setCopiedRef(false);
    }
  }

  if (submittedRecord) {
    return (
      <Card className="mx-auto max-w-3xl">
        <CardContent className="space-y-5 pt-6">
          <Alert className="border-emerald-300 bg-emerald-50 text-emerald-950" role="status">
            <CheckCircle2 className="size-5 text-emerald-700" aria-hidden="true" />
            <AlertTitle className="text-base font-bold">
              Concern Submitted Successfully!
            </AlertTitle>
            <AlertDescription>
              Your report has been saved with status <strong>Submitted</strong> and assigned a unique tracking reference number.
            </AlertDescription>
          </Alert>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-slate-900 p-5 text-white">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Your Tracking Reference Number
              </div>
              <div className="mono mt-1 text-3xl font-extrabold text-amber-400">
                {submittedRecord.referenceNumber}
              </div>
              <div className="mt-1 text-xs text-slate-300">
                Submitted on {formatDateTime(submittedRecord.createdAt)} • Status:{' '}
                <strong className="text-white">{submittedRecord.status}</strong>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCopyReference}
                className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
              >
                {copiedRef ? (
                  <Check className="size-4" aria-hidden="true" />
                ) : (
                  <ClipboardCopy className="size-4" aria-hidden="true" />
                )}
                {copiedRef ? 'Copied Reference' : 'Copy Reference #'}
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => onTrackReference(submittedRecord.referenceNumber)}
                className="bg-amber-400 text-slate-950 hover:bg-amber-300"
              >
                <Search className="size-4" aria-hidden="true" />
                Track This Concern
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <CategoryBadge category={submittedRecord.category} />
                <StatusBadge status={submittedRecord.status} />
              </div>
              <p className="text-sm leading-relaxed text-foreground">
                {submittedRecord.description}
              </p>
              <div className="text-sm text-muted-foreground">
                <strong className="text-foreground">Location:</strong>{' '}
                {submittedRecord.location.barangay} — {submittedRecord.location.landmark}
              </div>
              <div className="mono text-xs text-muted-foreground">
                Coordinates: {submittedRecord.location.lat.toFixed(6)},{' '}
                {submittedRecord.location.lng.toFixed(6)}
              </div>
            </div>

            <div>
              <img
                src={submittedRecord.photoDataUrl}
                alt="Submitted concern evidence preview"
                className="max-h-52 w-full rounded-lg border object-cover"
              />
            </div>
          </div>

          <Separator />

          <div className="flex flex-wrap gap-2.5">
            <Button
              type="button"
              onClick={() => onTrackReference(submittedRecord.referenceNumber)}
            >
              <Search className="size-4" aria-hidden="true" />
              Open Resident Concern Tracker
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleResetFormForAnother}
            >
              Submit Another Concern
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const errorCount = Object.keys(errors).length;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <CardTitle className="text-2xl font-extrabold">
              Submit a Community Concern
            </CardTitle>
            <CardDescription>
              Report an infrastructure, flooding, sanitation, lighting, or peace and order concern anywhere in the City of Cabuyao.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted-foreground">
              Reporter: <strong className="text-foreground">{currentUser.name}</strong> ({currentUser.barangay})
            </span>
            {currentUser.role === 'Resident' && (
              <VerificationBadge status={currentUser.verificationStatus} />
            )}
          </div>
        </CardHeader>
      </Card>

      {currentUser.role === 'Resident' &&
        currentUser.verificationStatus === 'Pending' && (
          <Alert className="border-amber-300 bg-amber-50 text-amber-950" role="status">
            <ShieldAlert className="size-4 text-amber-700" aria-hidden="true" />
            <AlertTitle>Resident Verification Pending</AlertTitle>
            <AlertDescription>
              Your account is awaiting Barangay Admin verification. You can still submit concerns now — Barangay Staff will see your <strong>Pending</strong> badge during the authenticity check.
            </AlertDescription>
          </Alert>
        )}

      {submitAttempted && errorCount > 0 && (
        <Alert variant="destructive" role="alert">
          <AlertCircle className="size-4" aria-hidden="true" />
          <AlertTitle>
            Please correct {errorCount} required field{errorCount > 1 ? 's' : ''} before submitting:
          </AlertTitle>
          <AlertDescription>
            <ul className="mt-1 list-disc pl-5">
              {Object.values(errors).map((msg, idx) => (
                <li key={idx}>{msg}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12"
      >
        {/* Left Column: Details & Photo */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-base font-bold">
              1. Concern Details &amp; Photo Evidence
            </CardTitle>
            <CardDescription>
              Choose a category, describe the issue, and attach visual evidence.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <fieldset className="space-y-2.5" aria-invalid={Boolean(errors.category)}>
              <legend className="text-sm font-semibold">
                Category <span className="text-destructive">*</span>
              </legend>
              <RadioGroup
                value={category}
                onValueChange={(val) => {
                  setCategory(val as ConcernCategory);
                  clearError('category');
                }}
                className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2"
              >
                {CONCERN_CATEGORIES.map((cat, idx) => (
                  <Label
                    key={cat.id}
                    htmlFor={`${uid}-cat-${cat.id}`}
                    className="flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 transition-colors hover:bg-muted/50 has-data-[state=checked]:border-primary has-data-[state=checked]:bg-primary/5 has-data-[state=checked]:ring-2 has-data-[state=checked]:ring-primary/15"
                  >
                    <RadioGroupItem
                      ref={idx === 0 ? categoryRef : undefined}
                      value={cat.id}
                      id={`${uid}-cat-${cat.id}`}
                      className="mt-0.5"
                    />
                    <div className="space-y-0.5">
                      <span
                        className="flex items-center gap-1.5 text-sm font-bold"
                        style={{ color: cat.color }}
                      >
                        <CategoryIcon category={cat.id} className="size-3.5" />
                        {cat.label}
                      </span>
                      <span className="block text-xs font-normal text-muted-foreground">
                        {cat.description}
                      </span>
                    </div>
                  </Label>
                ))}
              </RadioGroup>
              {errors.category && (
                <p className="flex items-center gap-1 text-xs font-medium text-destructive">
                  <AlertCircle className="size-3.5" aria-hidden="true" />
                  {errors.category}
                </p>
              )}
            </fieldset>

            <div className="space-y-1.5">
              <Label htmlFor={`${uid}-description`}>
                Concern Description <span className="text-destructive">*</span>
              </Label>
              <span id={`${uid}-desc-hint`} className="block text-xs text-muted-foreground">
                Describe what happened, severity, and nearest street or landmark (minimum 15 characters).
              </span>
              <Textarea
                ref={descriptionRef}
                id={`${uid}-description`}
                name="description"
                required
                minLength={15}
                value={description}
                aria-invalid={Boolean(errors.description)}
                aria-describedby={
                  errors.description
                    ? `${uid}-desc-hint ${uid}-err-desc`
                    : `${uid}-desc-hint`
                }
                onChange={(e) => {
                  setDescription(e.target.value);
                  if (e.target.value.trim().length >= 15) {
                    clearError('description');
                  }
                }}
                onBlur={() => {
                  if (
                    description.trim().length > 0 &&
                    description.trim().length < 15
                  ) {
                    setErrors((prev) => ({
                      ...prev,
                      description: `Description must be at least 15 characters (currently ${description.trim().length}).`,
                    }));
                  }
                }}
                placeholder="Example: Clogged storm drain near Katapatan main gate causing ankle-deep flooding during heavy rain..."
                className="min-h-28 text-base md:text-sm"
              />
              <div className="flex items-center justify-between gap-2">
                {errors.description ? (
                  <p
                    id={`${uid}-err-desc`}
                    className="flex items-center gap-1 text-xs font-medium text-destructive"
                  >
                    <AlertCircle className="size-3.5" aria-hidden="true" />
                    {errors.description}
                  </p>
                ) : (
                  <span className="text-xs text-muted-foreground">
                    Clear details speed up Barangay verification.
                  </span>
                )}
                <span className="mono text-xs text-muted-foreground">
                  {description.trim().length} chars
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${uid}-photo`}>
                Photo Evidence <span className="text-destructive">*</span>
              </Label>
              <span className="block text-xs text-muted-foreground">
                Attach a photo showing the reported issue (JPG, PNG, or WebP).
              </span>

              {!photoDataUrl ? (
                <div
                  className={`flex flex-col items-center gap-3 rounded-xl border-2 border-dashed p-5 text-center ${
                    errors.photo
                      ? 'border-destructive bg-destructive/5'
                      : 'border-border bg-muted/40'
                  }`}
                >
                  <Camera className="size-7 text-muted-foreground" aria-hidden="true" />
                  <div className="flex flex-wrap justify-center gap-2">
                    <Button type="button" variant="secondary" size="sm" asChild>
                      <label htmlFor={`${uid}-photo`} className="cursor-pointer">
                        <ImagePlus className="size-4" aria-hidden="true" />
                        {photoLoading ? 'Processing Photo...' : 'Upload Photo File'}
                      </label>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleAttachSamplePhoto}
                    >
                      Attach Sample Field Photo (Demo)
                    </Button>
                  </div>
                  <input
                    ref={photoInputRef}
                    id={`${uid}-photo`}
                    type="file"
                    accept="image/*"
                    className="visually-hidden"
                    aria-invalid={Boolean(errors.photo)}
                    onChange={handleFileChange}
                  />
                </div>
              ) : (
                <div className="overflow-hidden rounded-xl border bg-muted/30">
                  <img
                    src={photoDataUrl}
                    alt="Uploaded concern photo preview"
                    className="max-h-56 w-full object-cover"
                  />
                  <div className="flex items-center justify-between gap-2 border-t px-3 py-2">
                    <span className="truncate text-xs font-medium text-muted-foreground">
                      {photoName || 'Uploaded image'}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() => {
                        setPhotoDataUrl('');
                        setPhotoName('');
                      }}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                      Remove
                    </Button>
                  </div>
                </div>
              )}

              {errors.photo && (
                <p className="flex items-center gap-1 text-xs font-medium text-destructive">
                  <AlertCircle className="size-3.5" aria-hidden="true" />
                  {errors.photo}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Right Column: Interactive Cabuyao Map Pin Drop & Submit */}
        <Card ref={mapSectionRef} className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="text-base font-bold">
              2. Map Location Pin Drop (Cabuyao){' '}
              <span className="text-destructive">*</span>
            </CardTitle>
            <CardDescription>
              Click anywhere on the Cabuyao GIS map to drop a pin and capture exact latitude &amp; longitude coordinates.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <CabuyaoMap
              mode="picker"
              selectedLocation={location}
              onSelectLocation={handleMapPinSelect}
              height={370}
            />

            {errors.location && (
              <Alert variant="destructive">
                <AlertCircle className="size-4" aria-hidden="true" />
                <AlertDescription>{errors.location}</AlertDescription>
              </Alert>
            )}

            <div
              className={`grid grid-cols-1 items-center gap-3 rounded-xl border p-3.5 sm:grid-cols-2 ${
                location
                  ? 'border-emerald-300 bg-emerald-50/60'
                  : 'border-border bg-muted/40'
              }`}
            >
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Pinned Coordinates
                </div>
                <div className="mono mt-0.5 text-sm font-bold text-foreground">
                  {location
                    ? `${location.lat.toFixed(6)}, ${location.lng.toFixed(6)}`
                    : 'No pin dropped yet'}
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor={`${uid}-brgy-select`} className="text-xs text-muted-foreground">
                  Detected / Selected Barangay
                </Label>
                <Select
                  value={location?.barangay || ''}
                  onValueChange={handleBarangaySelectChange}
                >
                  <SelectTrigger id={`${uid}-brgy-select`} className="h-9 w-full bg-background">
                    <SelectValue placeholder="Select or click map..." />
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
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${uid}-landmark`}>
                Specific Street / Landmark (Optional)
              </Label>
              <Input
                id={`${uid}-landmark`}
                type="text"
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                placeholder="e.g., Front of Katapatan Elementary School Gate 2"
                className="h-10 text-base md:text-sm"
              />
            </div>

            <Button type="submit" size="lg" className="h-11 w-full text-base">
              <Send className="size-4" aria-hidden="true" />
              Submit Concern to BarangayConnect
            </Button>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
