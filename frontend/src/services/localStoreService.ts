import {
  INITIAL_CONCERNS,
  INITIAL_USERS,
  generateEvidencePhotoDataUrl,
} from '@/data/cabuyaoData';
import type { ConcernCategory, ConcernRecord, UserAccount } from '@/types/domain';

/**
 * Client-side prototype persistence layer.
 * Note: Laravel API endpoints under /backend/routes/api.php are prepared for future integration
 * and intentionally not called yet so the UI remains 100% standalone.
 */
const STORAGE_KEYS = {
  users: 'barangayconnect_users_v2',
  concerns: 'barangayconnect_concerns_v2',
  session: 'barangayconnect_session_v2',
};

export function loadUsers(): UserAccount[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.users);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(INITIAL_USERS));
      return INITIAL_USERS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_USERS;
  } catch {
    return INITIAL_USERS;
  }
}

export function saveUsers(users: UserAccount[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(users));
  } catch (err) {
    console.warn('Unable to persist users to localStorage:', err);
  }
}

export function loadConcerns(): ConcernRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.concerns);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.concerns, JSON.stringify(INITIAL_CONCERNS));
      return INITIAL_CONCERNS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : INITIAL_CONCERNS;
  } catch {
    return INITIAL_CONCERNS;
  }
}

export function saveConcerns(concerns: ConcernRecord[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEYS.concerns, JSON.stringify(concerns));
    return true;
  } catch (err) {
    console.warn('Unable to persist concerns to localStorage:', err);
    return false;
  }
}

export function loadSessionUserId(): string {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.session);
    if (raw === null) {
      localStorage.setItem(STORAGE_KEYS.session, 'usr-res-verified');
      return 'usr-res-verified';
    }
    if (raw === '__signed_out__') {
      return '';
    }
    return raw;
  } catch {
    return 'usr-res-verified';
  }
}

export function saveSessionUserId(userId: string): void {
  try {
    localStorage.setItem(STORAGE_KEYS.session, userId || '__signed_out__');
  } catch (err) {
    console.warn('Unable to persist session to localStorage:', err);
  }
}

export function resetAllDemoData() {
  localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(INITIAL_USERS));
  localStorage.setItem(STORAGE_KEYS.concerns, JSON.stringify(INITIAL_CONCERNS));
  localStorage.setItem(STORAGE_KEYS.session, 'usr-res-verified');
  return {
    users: INITIAL_USERS,
    concerns: INITIAL_CONCERNS,
    sessionUserId: 'usr-res-verified',
  };
}

export function generateReferenceNumber(existingConcerns: ConcernRecord[]): string {
  const existingSet = new Set(
    existingConcerns.map((c) => c.referenceNumber.toUpperCase())
  );
  let seq = 111;
  for (const c of existingConcerns) {
    const match = /^BC-2026-(\d{4})$/.exec(c.referenceNumber);
    if (match) {
      const n = Number(match[1]);
      if (n >= seq) seq = n + 1;
    }
  }
  while (seq < 9999) {
    const candidate = `BC-2026-${String(seq).padStart(4, '0')}`;
    if (!existingSet.has(candidate)) {
      return candidate;
    }
    seq += 1;
  }
  let fallback = `BC-2026-${Math.floor(1000 + Math.random() * 9000)}`;
  while (existingSet.has(fallback)) {
    fallback = `BC-2026-${Math.floor(1000 + Math.random() * 9000)}`;
  }
  return fallback;
}

export function compressImageFile(
  file: File,
  maxWidth = 880,
  quality = 0.78
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file (PNG, JPG, WebP, or GIF).'));
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      reject(new Error('Image file must be smaller than 10 MB.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () =>
        reject(new Error('The selected file could not be decoded as an image.'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        try {
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          resolve(dataUrl);
        } catch {
          resolve(String(reader.result));
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function createSampleUploadPhoto(
  category: ConcernCategory | '',
  barangay: string
): string {
  return generateEvidencePhotoDataUrl(
    category || 'Infrastructure',
    `Citizen Capture (${category || 'Field Report'})`,
    barangay || 'Brgy. Banay-banay'
  );
}

export function formatDateTime(isoString: string | null | undefined): string {
  if (!isoString) return '—';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateShort(isoString: string | null | undefined): string {
  if (!isoString) return '—';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatMonthLabel(yearMonth: string): string {
  const [y, m] = yearMonth.split('-').map(Number);
  if (!y || !m) return yearMonth;
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString('en-PH', { year: 'numeric', month: 'short' });
}

export function getResolutionHours(concern: ConcernRecord | null | undefined): number | null {
  if (!concern?.resolvedAt || !concern?.createdAt) return null;
  const start = new Date(concern.createdAt).getTime();
  const end = new Date(concern.resolvedAt).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return null;
  return Number(((end - start) / (1000 * 60 * 60)).toFixed(1));
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportConcernsCsv({
  concerns,
  users,
  reportType,
  areaFilter,
  dateFrom,
  dateTo,
}: {
  concerns: ConcernRecord[];
  users: UserAccount[];
  reportType: string;
  areaFilter?: string;
  dateFrom: string;
  dateTo: string;
}) {
  const userLookup = new Map(users.map((u) => [u.id, u]));

  const metadataRows = [
    ['BarangayConnect — City of Cabuyao Official Report'],
    ['Initiative', 'IHELP Protection Pillar • University of Cabuyao (PnC) CCS Group SEB-7'],
    ['Report Type', reportType || 'Comprehensive Overview'],
    ['Barangay / Area Scope', areaFilter || 'All Cabuyao Barangays'],
    ['Date Range', `${dateFrom || 'All Start'} to ${dateTo || 'Present'}`],
    ['Generated At', new Date().toLocaleString('en-PH')],
    ['Total Records Exported', String(concerns.length)],
    [],
  ];

  const headers = [
    'Reference Number',
    'Submitted At',
    'Last Updated',
    'Category',
    'Barangay',
    'Landmark',
    'Latitude',
    'Longitude',
    'Description',
    'Resident Name',
    'Resident Verification Status',
    'Authenticity Flag',
    'Workflow Status',
    'Assigned Personnel',
    'Admin Remarks',
    'Closure Reason',
    'Resolution Time (Hours)',
  ];

  const dataRows = concerns.map((c) => {
    const resident = userLookup.get(c.residentId);
    const verificationStatus = resident ? resident.verificationStatus : 'Pending';
    const resHours = getResolutionHours(c);
    return [
      c.referenceNumber,
      formatDateTime(c.createdAt),
      formatDateTime(c.updatedAt),
      c.category,
      c.location?.barangay || '',
      c.location?.landmark || '',
      c.location?.lat ?? '',
      c.location?.lng ?? '',
      c.description,
      c.residentName,
      verificationStatus,
      c.authenticity,
      c.status,
      c.assignedPersonnel || 'Unassigned',
      c.remarks || '',
      c.closureReason || '',
      resHours !== null ? String(resHours) : '',
    ];
  });

  const allLines = [...metadataRows, headers, ...dataRows].map((row) =>
    row.map(escapeCsvCell).join(',')
  );
  const csvContent = '\uFEFF' + allLines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateStamp = new Date().toISOString().slice(0, 10);
  const slug = (reportType || 'overview').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  link.href = url;
  link.download = `barangayconnect-cabuyao-${slug}-${dateStamp}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
