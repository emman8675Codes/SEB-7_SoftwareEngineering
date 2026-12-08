import type {
  AuthenticityFlag,
  ConcernCategory,
  ConcernRecord,
  UserAccount,
  WorkflowStatus,
} from '@/types/domain';

export const CABUYAO_CENTER = {
  lat: 14.2786,
  lng: 121.1243,
};

export const CABUYAO_BOUNDS = {
  minLat: 14.23,
  maxLat: 14.298,
  minLng: 121.08,
  maxLng: 121.17,
};

export const MAP_VIEWBOX = {
  width: 900,
  height: 640,
};

export function latLngToSvg(lat: number, lng: number) {
  const x =
    ((lng - CABUYAO_BOUNDS.minLng) / (CABUYAO_BOUNDS.maxLng - CABUYAO_BOUNDS.minLng)) *
    MAP_VIEWBOX.width;
  const y =
    ((CABUYAO_BOUNDS.maxLat - lat) / (CABUYAO_BOUNDS.maxLat - CABUYAO_BOUNDS.minLat)) *
    MAP_VIEWBOX.height;
  return { x, y };
}

export function svgToLatLng(x: number, y: number) {
  const clampedX = Math.max(0, Math.min(MAP_VIEWBOX.width, x));
  const clampedY = Math.max(0, Math.min(MAP_VIEWBOX.height, y));
  const lng =
    CABUYAO_BOUNDS.minLng +
    (clampedX / MAP_VIEWBOX.width) * (CABUYAO_BOUNDS.maxLng - CABUYAO_BOUNDS.minLng);
  const lat =
    CABUYAO_BOUNDS.maxLat -
    (clampedY / MAP_VIEWBOX.height) * (CABUYAO_BOUNDS.maxLat - CABUYAO_BOUNDS.minLat);
  return {
    lat: Number(lat.toFixed(6)),
    lng: Number(lng.toFixed(6)),
  };
}

export function isWithinCabuyaoBounds(lat: number, lng: number): boolean {
  return (
    lat >= CABUYAO_BOUNDS.minLat &&
    lat <= CABUYAO_BOUNDS.maxLat &&
    lng >= CABUYAO_BOUNDS.minLng &&
    lng <= CABUYAO_BOUNDS.maxLng
  );
}

export interface CabuyaoBarangay {
  id: string;
  name: string;
  lat: number;
  lng: number;
  zone: string;
}

export const CABUYAO_BARANGAYS: CabuyaoBarangay[] = [
  { id: 'banay-banay', name: 'Brgy. Banay-banay', lat: 14.2655, lng: 121.1215, zone: 'Central / Katapatan' },
  { id: 'poblacion-1', name: 'Brgy. Poblacion Uno', lat: 14.2786, lng: 121.1243, zone: 'Urban Center' },
  { id: 'poblacion-2', name: 'Brgy. Poblacion Dos', lat: 14.2768, lng: 121.1268, zone: 'Urban Center' },
  { id: 'poblacion-3', name: 'Brgy. Poblacion Tres', lat: 14.2798, lng: 121.1275, zone: 'Urban Center' },
  { id: 'sala', name: 'Brgy. Sala', lat: 14.2865, lng: 121.1215, zone: 'North Corridor' },
  { id: 'niugan', name: 'Brgy. Niugan', lat: 14.2775, lng: 121.1135, zone: 'West Corridor' },
  { id: 'bigaa', name: 'Brgy. Bigaa', lat: 14.2895, lng: 121.135, zone: 'North-East' },
  { id: 'butong', name: 'Brgy. Butong', lat: 14.283, lng: 121.1485, zone: 'Lakeside' },
  { id: 'marinig', name: 'Brgy. Marinig', lat: 14.2725, lng: 121.1535, zone: 'Lakeside' },
  { id: 'gulod', name: 'Brgy. Gulod', lat: 14.259, lng: 121.158, zone: 'Lakeside' },
  { id: 'baclaran', name: 'Brgy. Baclaran', lat: 14.2485, lng: 121.1595, zone: 'Lakeside' },
  { id: 'mamatid', name: 'Brgy. Mamatid', lat: 14.2415, lng: 121.149, zone: 'South-East Hub' },
  { id: 'banlic', name: 'Brgy. Banlic', lat: 14.236, lng: 121.138, zone: 'South Highway' },
  { id: 'san-isidro', name: 'Brgy. San Isidro', lat: 14.2475, lng: 121.1345, zone: 'South-Central' },
  { id: 'pulo', name: 'Brgy. Pulo', lat: 14.2545, lng: 121.1275, zone: 'Industrial / Highway' },
  { id: 'diezmo', name: 'Brgy. Diezmo', lat: 14.2585, lng: 121.106, zone: 'West Industrial' },
  { id: 'pittland', name: 'Brgy. Pittland', lat: 14.249, lng: 121.095, zone: 'West Upland' },
  { id: 'casile', name: 'Brgy. Casile', lat: 14.239, lng: 121.086, zone: 'Upland' },
];

export function findNearestBarangay(lat: number, lng: number): CabuyaoBarangay {
  let closest = CABUYAO_BARANGAYS[0];
  let minDistance = Number.POSITIVE_INFINITY;
  for (const brgy of CABUYAO_BARANGAYS) {
    const dLat = brgy.lat - lat;
    const dLng = brgy.lng - lng;
    const dist = dLat * dLat + dLng * dLng;
    if (dist < minDistance) {
      minDistance = dist;
      closest = brgy;
    }
  }
  return closest;
}

export interface CategoryMeta {
  id: ConcernCategory;
  label: string;
  description: string;
  color: string;
  bg: string;
}

export const CONCERN_CATEGORIES: CategoryMeta[] = [
  {
    id: 'Infrastructure',
    label: 'Infrastructure',
    description: 'Roads, drainage covers, sidewalks, bridges',
    color: '#0369a1',
    bg: '#e0f2fe',
  },
  {
    id: 'Flooding',
    label: 'Flooding',
    description: 'Clogged canals, waterlogging, creek overflow',
    color: '#0f766e',
    bg: '#ccfbf1',
  },
  {
    id: 'Garbage',
    label: 'Garbage',
    description: 'Uncollected waste, illegal dumping, bins',
    color: '#b45309',
    bg: '#fef3c7',
  },
  {
    id: 'Streetlight',
    label: 'Streetlight',
    description: 'Busted lamp posts, dark streets, wiring',
    color: '#7c3aed',
    bg: '#ede9fe',
  },
  {
    id: 'Peace and Order',
    label: 'Peace and Order',
    description: 'Safety hazards, noise, obstructions, patrols',
    color: '#be123c',
    bg: '#ffe4e6',
  },
];

// Strict workflow progression per Sequence Diagram Fig. 6
export const ALLOWED_PROGRESSION: WorkflowStatus[] = [
  'Submitted',
  'Under Review',
  'In Progress',
  'Resolved',
];

export const ALL_STATUSES: WorkflowStatus[] = [
  'Submitted',
  'Under Review',
  'In Progress',
  'Resolved',
  'Closed',
];

export const AUTHENTICITY_FLAGS: AuthenticityFlag[] = [
  'Pending Review',
  'Verified',
  'Duplicate',
  'Invalid',
];

export const PERSONNEL_ROSTER: string[] = [
  'Engr. Marco Villanueva (City Engineering)',
  'DRRMO Flood & Drainage Unit Alpha',
  'CENRO Sanitation & Waste Team',
  'Cabuyao Streetlight & Electrical Crew',
  'Barangay Tanod / IHELP Patrol Unit',
  'Brgy. Banay-banay Action Desk',
  'Brgy. Mamatid Public Works Unit',
];

export function validateStatusTransition(
  concern: ConcernRecord | null | undefined,
  targetStatus: WorkflowStatus
): { valid: boolean; reason: string } {
  if (!concern) {
    return { valid: false, reason: 'No concern selected.' };
  }
  if (
    concern.status === 'Closed' ||
    concern.authenticity === 'Duplicate' ||
    concern.authenticity === 'Invalid'
  ) {
    return {
      valid: false,
      reason: `This concern is closed (${concern.authenticity}). Closed concerns cannot advance in status.`,
    };
  }
  if (concern.authenticity !== 'Verified') {
    return {
      valid: false,
      reason:
        'Authenticity check required: Please flag the concern as "Verified" before advancing its status.',
    };
  }
  if (targetStatus === 'Closed') {
    return {
      valid: false,
      reason:
        'Concerns are only marked Closed automatically when flagged as Duplicate or Invalid in the Authenticity Check.',
    };
  }

  const currentIndex = ALLOWED_PROGRESSION.indexOf(concern.status);
  const targetIndex = ALLOWED_PROGRESSION.indexOf(targetStatus);

  if (targetIndex === -1) {
    return { valid: false, reason: `Unknown status "${targetStatus}".` };
  }
  if (targetIndex === currentIndex) {
    return {
      valid: false,
      reason: `Status is already "${concern.status}". Select the next step ("${
        ALLOWED_PROGRESSION[currentIndex + 1] || 'None — already Resolved'
      }") or save personnel/remarks notes instead.`,
    };
  }
  if (currentIndex === ALLOWED_PROGRESSION.length - 1) {
    return {
      valid: false,
      reason: 'This concern is already Resolved and cannot be modified further in the workflow.',
    };
  }
  if (targetIndex > currentIndex + 1) {
    const expectedNext = ALLOWED_PROGRESSION[currentIndex + 1];
    return {
      valid: false,
      reason: `Invalid status order: Cannot jump directly from "${concern.status}" to "${targetStatus}". Next allowed status is "${expectedNext}".`,
    };
  }
  if (targetIndex < currentIndex) {
    return {
      valid: false,
      reason: `Invalid status order: Cannot revert "${concern.status}" back to "${targetStatus}". Sequence is strictly Submitted → Under Review → In Progress → Resolved.`,
    };
  }

  return { valid: true, reason: '' };
}

export function generateEvidencePhotoDataUrl(
  category: ConcernCategory | string,
  caption: string,
  barangayName: string
): string {
  const paletteMap: Record<
    string,
    { bg1: string; bg2: string; accent: string; badge: string }
  > = {
    Infrastructure: { bg1: '#1e3a5f', bg2: '#334155', accent: '#38bdf8', badge: 'ROAD / DRAINAGE' },
    Flooding: { bg1: '#0f4c5c', bg2: '#134e4a', accent: '#2dd4bf', badge: 'FLOOD MONITOR' },
    Garbage: { bg1: '#451a03', bg2: '#78350f', accent: '#fbbf24', badge: 'WASTE REPORT' },
    Streetlight: { bg1: '#1e1b4b', bg2: '#312e81', accent: '#facc15', badge: 'NIGHT LIGHTING' },
    'Peace and Order': { bg1: '#4c0519', bg2: '#881337', accent: '#fb7185', badge: 'IHELP SAFETY' },
  };
  const pal = paletteMap[category] || paletteMap.Infrastructure;
  const safeCaption = String(caption || 'Field Evidence Capture')
    .replace(/[<>&"']/g, '')
    .slice(0, 44);
  const safeBrgy = String(barangayName || 'City of Cabuyao').replace(/[<>&"']/g, '');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${pal.bg1}"/>
        <stop offset="100%" stop-color="${pal.bg2}"/>
      </linearGradient>
    </defs>
    <rect width="640" height="400" fill="url(#sky)"/>
    <circle cx="520" cy="88" r="44" fill="${pal.accent}" opacity="0.22"/>
    <path d="M0 285 Q160 255 340 278 T640 265 L640 400 L0 400 Z" fill="#0f172a" opacity="0.55"/>
    <rect x="42" y="210" width="84" height="120" rx="4" fill="#1e293b" opacity="0.8"/>
    <rect x="148" y="180" width="110" height="150" rx="4" fill="#0f172a" opacity="0.72"/>
    <rect x="430" y="195" width="160" height="135" rx="4" fill="#1e293b" opacity="0.78"/>
    <path d="M70 390 L270 285 L370 285 L570 390 Z" fill="#334155"/>
    <line x1="320" y1="292" x2="320" y2="386" stroke="#fbbf24" stroke-width="5" stroke-dasharray="16 12"/>
    <circle cx="320" cy="316" r="24" fill="${pal.accent}" opacity="0.32"/>
    <circle cx="320" cy="316" r="10" fill="${pal.accent}"/>
    <rect x="24" y="24" width="168" height="30" rx="6" fill="rgba(15,23,42,0.85)" stroke="${pal.accent}" stroke-width="1.5"/>
    <text x="108" y="44" fill="${pal.accent}" font-family="Inter, Arial, sans-serif" font-size="13" font-weight="bold" text-anchor="middle">${pal.badge}</text>
    <rect x="20" y="328" width="600" height="52" rx="8" fill="rgba(15,23,42,0.88)"/>
    <text x="36" y="350" fill="#f8fafc" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="bold">${safeCaption}</text>
    <text x="36" y="370" fill="#cbd5e1" font-family="Inter, Arial, sans-serif" font-size="12">${safeBrgy}, City of Cabuyao • BarangayConnect Geo-Tagged Evidence</text>
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const INITIAL_USERS: UserAccount[] = [
  {
    id: 'usr-res-verified',
    name: 'Juan Dela Cruz',
    email: 'juan.delacruz@cabuyao.ph',
    password: 'Password123!',
    contact: '0917-482-1930',
    barangay: 'Brgy. Banay-banay',
    address: 'Katapatan Homes Phase 2, Banay-banay, Cabuyao',
    role: 'Resident',
    verificationStatus: 'Verified',
    verifiedAt: '2026-11-10T09:15:00+08:00',
    verifiedBy: 'Hon. Elena Reyes (Barangay Admin)',
    createdAt: '2026-11-08T14:20:00+08:00',
  },
  {
    id: 'usr-res-pending',
    name: 'Maria Clara Santos',
    email: 'maria.santos@cabuyao.ph',
    password: 'Password123!',
    contact: '0928-615-4082',
    barangay: 'Brgy. Mamatid',
    address: 'Blk 14 Lot 8 Mabuhay City, Mamatid, Cabuyao',
    role: 'Resident',
    verificationStatus: 'Pending',
    verifiedAt: null,
    verifiedBy: null,
    createdAt: '2026-11-29T16:40:00+08:00',
  },
  {
    id: 'usr-res-pending-2',
    name: 'Carlo Mendoza',
    email: 'carlo.mendoza@pnc.edu.ph',
    password: 'Password123!',
    contact: '0995-334-8821',
    barangay: 'Brgy. Sala',
    address: 'Purok 3, National Highway, Sala, Cabuyao',
    role: 'Resident',
    verificationStatus: 'Pending',
    verifiedAt: null,
    verifiedBy: null,
    createdAt: '2026-11-30T10:05:00+08:00',
  },
  {
    id: 'usr-admin-1',
    name: 'Hon. Elena Reyes',
    email: 'admin@barangayconnect.cabuyao.gov.ph',
    password: 'Admin123!',
    contact: '0918-900-1122',
    barangay: 'Brgy. Poblacion Uno',
    address: 'Cabuyao City Operations & IHELP Desk',
    role: 'Barangay Admin',
    verificationStatus: 'Verified',
    verifiedAt: '2026-11-01T08:00:00+08:00',
    verifiedBy: 'System Administrator',
    createdAt: '2026-11-01T08:00:00+08:00',
  },
  {
    id: 'usr-staff-1',
    name: 'Engr. Marco Villanueva',
    email: 'staff@barangayconnect.cabuyao.gov.ph',
    password: 'Staff123!',
    contact: '0917-555-0194',
    barangay: 'Brgy. Banay-banay',
    address: 'Barangay Action Desk & Engineering Unit',
    role: 'Barangay Staff',
    verificationStatus: 'Verified',
    verifiedAt: '2026-11-01T08:00:00+08:00',
    verifiedBy: 'Hon. Elena Reyes',
    createdAt: '2026-11-01T08:00:00+08:00',
  },
];

export const INITIAL_CONCERNS: ConcernRecord[] = [
  {
    id: 'BC-2026-0101',
    referenceNumber: 'BC-2026-0101',
    residentId: 'usr-res-verified',
    residentName: 'Juan Dela Cruz',
    residentEmail: 'juan.delacruz@cabuyao.ph',
    category: 'Flooding',
    description:
      'Clogged storm drainage inlet near Katapatan entrance causing knee-deep water accumulation after afternoon rain. Commuters and Pamantasan students have difficulty crossing.',
    location: {
      lat: 14.2658,
      lng: 121.1222,
      barangay: 'Brgy. Banay-banay',
      landmark: 'Near Katapatan Gate & PnC Access Rd',
    },
    photoDataUrl: generateEvidencePhotoDataUrl(
      'Flooding',
      'Clogged Drainage Inlet - Katapatan',
      'Brgy. Banay-banay'
    ),
    photoName: 'banay_drainage_flood.jpg',
    authenticity: 'Verified',
    status: 'Resolved',
    assignedPersonnel: 'DRRMO Flood & Drainage Unit Alpha',
    remarks: 'Silt and plastic debris cleared; culvert flushed and tested clear.',
    closureReason: '',
    createdAt: '2026-10-12T08:30:00+08:00',
    updatedAt: '2026-10-14T15:45:00+08:00',
    resolvedAt: '2026-10-14T15:45:00+08:00',
    history: [
      {
        action: 'Submitted',
        status: 'Submitted',
        actor: 'Juan Dela Cruz',
        remarks: 'Initial citizen report tagged via map pin.',
        timestamp: '2026-10-12T08:30:00+08:00',
      },
      {
        action: 'Authenticity Verified',
        status: 'Submitted',
        actor: 'Hon. Elena Reyes',
        remarks: 'Verified resident report and photo evidence.',
        timestamp: '2026-10-12T10:15:00+08:00',
      },
      {
        action: 'Status Updated',
        status: 'Under Review',
        actor: 'Hon. Elena Reyes',
        remarks: 'Routed to DRRMO Flood & Drainage Unit Alpha.',
        timestamp: '2026-10-12T10:30:00+08:00',
      },
      {
        action: 'Status Updated',
        status: 'In Progress',
        actor: 'DRRMO Flood & Drainage Unit Alpha',
        remarks: 'Declogging crew and vacuum truck deployed on-site.',
        timestamp: '2026-10-13T09:00:00+08:00',
      },
      {
        action: 'Status Updated',
        status: 'Resolved',
        actor: 'DRRMO Flood & Drainage Unit Alpha',
        remarks: 'Silt and plastic debris cleared; culvert flushed and tested clear.',
        timestamp: '2026-10-14T15:45:00+08:00',
      },
    ],
  },
  {
    id: 'BC-2026-0102',
    referenceNumber: 'BC-2026-0102',
    residentId: 'usr-res-verified',
    residentName: 'Juan Dela Cruz',
    residentEmail: 'juan.delacruz@cabuyao.ph',
    category: 'Streetlight',
    description:
      'Three consecutive LED streetlamp posts along Cabuyao Poblacion Plaza perimeter have been flickering and completely dark since Tuesday evening.',
    location: {
      lat: 14.2789,
      lng: 121.1246,
      barangay: 'Brgy. Poblacion Uno',
      landmark: 'Cabuyao Town Plaza East Corner',
    },
    photoDataUrl: generateEvidencePhotoDataUrl(
      'Streetlight',
      'Unlit Streetlights - Town Plaza',
      'Brgy. Poblacion Uno'
    ),
    photoName: 'plaza_streetlight_out.jpg',
    authenticity: 'Verified',
    status: 'In Progress',
    assignedPersonnel: 'Cabuyao Streetlight & Electrical Crew',
    remarks: 'Relay breaker replaced; awaiting new 100W LED luminaire installation.',
    closureReason: '',
    createdAt: '2026-11-24T19:40:00+08:00',
    updatedAt: '2026-11-28T14:10:00+08:00',
    resolvedAt: null,
    history: [
      {
        action: 'Submitted',
        status: 'Submitted',
        actor: 'Juan Dela Cruz',
        remarks: 'Nighttime safety visibility concern reported.',
        timestamp: '2026-11-24T19:40:00+08:00',
      },
      {
        action: 'Authenticity Verified',
        status: 'Submitted',
        actor: 'Engr. Marco Villanueva',
        remarks: 'Confirmed outage during night inspection.',
        timestamp: '2026-11-25T08:15:00+08:00',
      },
      {
        action: 'Status Updated',
        status: 'Under Review',
        actor: 'Engr. Marco Villanueva',
        remarks: 'Electrical crew scheduled for feeder inspection.',
        timestamp: '2026-11-25T09:00:00+08:00',
      },
      {
        action: 'Status Updated',
        status: 'In Progress',
        actor: 'Cabuyao Streetlight & Electrical Crew',
        remarks: 'Relay breaker replaced; awaiting new 100W LED luminaire installation.',
        timestamp: '2026-11-28T14:10:00+08:00',
      },
    ],
  },
  {
    id: 'BC-2026-0103',
    referenceNumber: 'BC-2026-0103',
    residentId: 'usr-res-pending',
    residentName: 'Maria Clara Santos',
    residentEmail: 'maria.santos@cabuyao.ph',
    category: 'Garbage',
    description:
      'Uncollected household and market waste bags piling up beside Mabuhay City Phase 1 corner road for 3 days, attracting stray dogs.',
    location: {
      lat: 14.2422,
      lng: 121.1485,
      barangay: 'Brgy. Mamatid',
      landmark: 'Mabuhay City Phase 1 Market Corner',
    },
    photoDataUrl: generateEvidencePhotoDataUrl(
      'Garbage',
      'Uncollected Waste Pile - Mamatid',
      'Brgy. Mamatid'
    ),
    photoName: 'mamatid_waste.jpg',
    authenticity: 'Pending Review',
    status: 'Submitted',
    assignedPersonnel: '',
    remarks: '',
    closureReason: '',
    createdAt: '2026-11-30T07:50:00+08:00',
    updatedAt: '2026-11-30T07:50:00+08:00',
    resolvedAt: null,
    history: [
      {
        action: 'Submitted',
        status: 'Submitted',
        actor: 'Maria Clara Santos',
        remarks: 'Concern submitted and awaiting Barangay authenticity check.',
        timestamp: '2026-11-30T07:50:00+08:00',
      },
    ],
  },
  {
    id: 'BC-2026-0104',
    referenceNumber: 'BC-2026-0104',
    residentId: 'usr-res-verified',
    residentName: 'Juan Dela Cruz',
    residentEmail: 'juan.delacruz@cabuyao.ph',
    category: 'Infrastructure',
    description:
      'Deep pothole and broken concrete drainage cover along Manila South Road northbound lane near Sala Elementary School pedestrian crossing.',
    location: {
      lat: 14.2861,
      lng: 121.1219,
      barangay: 'Brgy. Sala',
      landmark: 'Manila South Rd near Sala Elem. School',
    },
    photoDataUrl: generateEvidencePhotoDataUrl(
      'Infrastructure',
      'Damaged Road & Culvert - Brgy. Sala',
      'Brgy. Sala'
    ),
    photoName: 'sala_pothole.jpg',
    authenticity: 'Verified',
    status: 'Under Review',
    assignedPersonnel: 'Engr. Marco Villanueva (City Engineering)',
    remarks: 'Site measured; pre-cast concrete slab cover requested from depot.',
    closureReason: '',
    createdAt: '2026-11-27T11:20:00+08:00',
    updatedAt: '2026-11-29T10:00:00+08:00',
    resolvedAt: null,
    history: [
      {
        action: 'Submitted',
        status: 'Submitted',
        actor: 'Juan Dela Cruz',
        remarks: 'Hazard to motorcycles and school pedestrians.',
        timestamp: '2026-11-27T11:20:00+08:00',
      },
      {
        action: 'Authenticity Verified',
        status: 'Submitted',
        actor: 'Hon. Elena Reyes',
        remarks: 'Confirmed hazard via photo and barangay desk call.',
        timestamp: '2026-11-27T14:15:00+08:00',
      },
      {
        action: 'Status Updated',
        status: 'Under Review',
        actor: 'Hon. Elena Reyes',
        remarks: 'Site measured; pre-cast concrete slab cover requested from depot.',
        timestamp: '2026-11-29T10:00:00+08:00',
      },
    ],
  },
  {
    id: 'BC-2026-0105',
    referenceNumber: 'BC-2026-0105',
    residentId: 'usr-res-pending-2',
    residentName: 'Carlo Mendoza',
    residentEmail: 'carlo.mendoza@pnc.edu.ph',
    category: 'Flooding',
    description:
      'Duplicate report regarding Katapatan drainage overflow near Banay-banay crossing after afternoon rains.',
    location: {
      lat: 14.2654,
      lng: 121.1218,
      barangay: 'Brgy. Banay-banay',
      landmark: 'Katapatan Main Crossing',
    },
    photoDataUrl: generateEvidencePhotoDataUrl(
      'Flooding',
      'Duplicate Drainage Report - Katapatan',
      'Brgy. Banay-banay'
    ),
    photoName: 'katapatan_dup.jpg',
    authenticity: 'Duplicate',
    status: 'Closed',
    assignedPersonnel: 'Brgy. Banay-banay Action Desk',
    remarks: 'Merged into primary ticket BC-2026-0101 covering the same drainage culvert.',
    closureReason:
      'Duplicate of existing verified concern BC-2026-0101 (same coordinates & incident).',
    createdAt: '2026-10-12T11:05:00+08:00',
    updatedAt: '2026-10-12T13:10:00+08:00',
    resolvedAt: null,
    history: [
      {
        action: 'Submitted',
        status: 'Submitted',
        actor: 'Carlo Mendoza',
        remarks: 'Concern submitted via BarangayConnect.',
        timestamp: '2026-10-12T11:05:00+08:00',
      },
      {
        action: 'Flagged Duplicate & Closed',
        status: 'Closed',
        actor: 'Hon. Elena Reyes',
        remarks:
          'Duplicate of existing verified concern BC-2026-0101 (same coordinates & incident).',
        timestamp: '2026-10-12T13:10:00+08:00',
      },
    ],
  },
  {
    id: 'BC-2026-0106',
    referenceNumber: 'BC-2026-0106',
    residentId: 'usr-res-verified',
    residentName: 'Juan Dela Cruz',
    residentEmail: 'juan.delacruz@cabuyao.ph',
    category: 'Peace and Order',
    description:
      'Abandoned cargo trailer obstructing one lane near Pulo-Diezmo industrial intersection, causing heavy congestion during shift changes.',
    location: {
      lat: 14.2548,
      lng: 121.1271,
      barangay: 'Brgy. Pulo',
      landmark: 'Pulo-Diezmo Junction',
    },
    photoDataUrl: generateEvidencePhotoDataUrl(
      'Peace and Order',
      'Lane Obstruction - Pulo Junction',
      'Brgy. Pulo'
    ),
    photoName: 'pulo_obstruction.jpg',
    authenticity: 'Verified',
    status: 'Resolved',
    assignedPersonnel: 'Barangay Tanod / IHELP Patrol Unit',
    remarks: 'Owner contacted and vehicle towed from carriageway; traffic restored.',
    closureReason: '',
    createdAt: '2026-11-18T06:45:00+08:00',
    updatedAt: '2026-11-18T14:30:00+08:00',
    resolvedAt: '2026-11-18T14:30:00+08:00',
    history: [
      {
        action: 'Submitted',
        status: 'Submitted',
        actor: 'Juan Dela Cruz',
        remarks: 'Obstruction reported during morning commute.',
        timestamp: '2026-11-18T06:45:00+08:00',
      },
      {
        action: 'Authenticity Verified',
        status: 'Submitted',
        actor: 'Engr. Marco Villanueva',
        remarks: 'Verified via CCTV & Tanod dispatch.',
        timestamp: '2026-11-18T07:30:00+08:00',
      },
      {
        action: 'Status Updated',
        status: 'Under Review',
        actor: 'Engr. Marco Villanueva',
        remarks: 'Assigned to Barangay Tanod / IHELP Patrol Unit.',
        timestamp: '2026-11-18T07:45:00+08:00',
      },
      {
        action: 'Status Updated',
        status: 'In Progress',
        actor: 'Barangay Tanod / IHELP Patrol Unit',
        remarks: 'Traffic enforcers on site; tow truck requested.',
        timestamp: '2026-11-18T09:15:00+08:00',
      },
      {
        action: 'Status Updated',
        status: 'Resolved',
        actor: 'Barangay Tanod / IHELP Patrol Unit',
        remarks: 'Owner contacted and vehicle towed from carriageway; traffic restored.',
        timestamp: '2026-11-18T14:30:00+08:00',
      },
    ],
  },
  {
    id: 'BC-2026-0107',
    referenceNumber: 'BC-2026-0107',
    residentId: 'usr-res-pending',
    residentName: 'Maria Clara Santos',
    residentEmail: 'maria.santos@cabuyao.ph',
    category: 'Garbage',
    description:
      'Test gibberish submission claiming UFO landing behind Marinig pier without valid site photo.',
    location: {
      lat: 14.2725,
      lng: 121.1538,
      barangay: 'Brgy. Marinig',
      landmark: 'Marinig Lakeside Pier',
    },
    photoDataUrl: generateEvidencePhotoDataUrl(
      'Garbage',
      'Flagged Unsubstantiated Claim',
      'Brgy. Marinig'
    ),
    photoName: 'unverified_img.jpg',
    authenticity: 'Invalid',
    status: 'Closed',
    assignedPersonnel: 'Brgy. Banay-banay Action Desk',
    remarks: 'Closed after inspection found no valid concern or waste hazard at coordinates.',
    closureReason:
      'Invalid / Non-actionable prank report; attached image unrelated to tagged location.',
    createdAt: '2026-11-20T21:15:00+08:00',
    updatedAt: '2026-11-21T09:00:00+08:00',
    resolvedAt: null,
    history: [
      {
        action: 'Submitted',
        status: 'Submitted',
        actor: 'Maria Clara Santos',
        remarks: 'Initial report submitted.',
        timestamp: '2026-11-20T21:15:00+08:00',
      },
      {
        action: 'Flagged Invalid & Closed',
        status: 'Closed',
        actor: 'Hon. Elena Reyes',
        remarks:
          'Invalid / Non-actionable prank report; attached image unrelated to tagged location.',
        timestamp: '2026-11-21T09:00:00+08:00',
      },
    ],
  },
  {
    id: 'BC-2026-0108',
    referenceNumber: 'BC-2026-0108',
    residentId: 'usr-res-verified',
    residentName: 'Juan Dela Cruz',
    residentEmail: 'juan.delacruz@cabuyao.ph',
    category: 'Flooding',
    description:
      'Lakeshore water rising along Marinig Southville road; drainage backflow valve needs clearing before evening high tide.',
    location: {
      lat: 14.2712,
      lng: 121.1544,
      barangay: 'Brgy. Marinig',
      landmark: 'Marinig Lakeside Road',
    },
    photoDataUrl: generateEvidencePhotoDataUrl(
      'Flooding',
      'Lakeside Backflow - Marinig',
      'Brgy. Marinig'
    ),
    photoName: 'marinig_tide.jpg',
    authenticity: 'Verified',
    status: 'In Progress',
    assignedPersonnel: 'DRRMO Flood & Drainage Unit Alpha',
    remarks: 'Portable dewatering pump positioned at Southville outfall.',
    closureReason: '',
    createdAt: '2026-11-26T16:00:00+08:00',
    updatedAt: '2026-11-29T08:45:00+08:00',
    resolvedAt: null,
    history: [
      {
        action: 'Submitted',
        status: 'Submitted',
        actor: 'Juan Dela Cruz',
        remarks: 'Lakeside tide backflow reported.',
        timestamp: '2026-11-26T16:00:00+08:00',
      },
      {
        action: 'Authenticity Verified',
        status: 'Submitted',
        actor: 'Hon. Elena Reyes',
        remarks: 'Verified by Marinig Barangay Council.',
        timestamp: '2026-11-26T17:10:00+08:00',
      },
      {
        action: 'Status Updated',
        status: 'Under Review',
        actor: 'Hon. Elena Reyes',
        remarks: 'Scheduled DRRMO pump assessment.',
        timestamp: '2026-11-27T08:00:00+08:00',
      },
      {
        action: 'Status Updated',
        status: 'In Progress',
        actor: 'DRRMO Flood & Drainage Unit Alpha',
        remarks: 'Portable dewatering pump positioned at Southville outfall.',
        timestamp: '2026-11-29T08:45:00+08:00',
      },
    ],
  },
  {
    id: 'BC-2026-0109',
    referenceNumber: 'BC-2026-0109',
    residentId: 'usr-res-verified',
    residentName: 'Juan Dela Cruz',
    residentEmail: 'juan.delacruz@cabuyao.ph',
    category: 'Garbage',
    description:
      'Overflowing communal skip bin near Niugan tricycle terminal; foul odor affecting nearby eateries.',
    location: {
      lat: 14.2772,
      lng: 121.1142,
      barangay: 'Brgy. Niugan',
      landmark: 'Niugan TODA Terminal',
    },
    photoDataUrl: generateEvidencePhotoDataUrl(
      'Garbage',
      'Overflowing Skip Bin - Niugan',
      'Brgy. Niugan'
    ),
    photoName: 'niugan_bin.jpg',
    authenticity: 'Verified',
    status: 'Resolved',
    assignedPersonnel: 'CENRO Sanitation & Waste Team',
    remarks: 'Skip bin hauled and area disinfected; collection frequency adjusted.',
    closureReason: '',
    createdAt: '2026-12-02T09:10:00+08:00',
    updatedAt: '2026-12-03T11:30:00+08:00',
    resolvedAt: '2026-12-03T11:30:00+08:00',
    history: [
      {
        action: 'Submitted',
        status: 'Submitted',
        actor: 'Juan Dela Cruz',
        remarks: 'Sanitation concern reported.',
        timestamp: '2026-12-02T09:10:00+08:00',
      },
      {
        action: 'Authenticity Verified',
        status: 'Submitted',
        actor: 'Engr. Marco Villanueva',
        remarks: 'Verified with barangay sanitation officer.',
        timestamp: '2026-12-02T10:40:00+08:00',
      },
      {
        action: 'Status Updated',
        status: 'Under Review',
        actor: 'Engr. Marco Villanueva',
        remarks: 'Dispatched to CENRO Sanitation & Waste Team.',
        timestamp: '2026-12-02T11:00:00+08:00',
      },
      {
        action: 'Status Updated',
        status: 'In Progress',
        actor: 'CENRO Sanitation & Waste Team',
        remarks: 'Compactor truck en route for special pickup.',
        timestamp: '2026-12-03T07:30:00+08:00',
      },
      {
        action: 'Status Updated',
        status: 'Resolved',
        actor: 'CENRO Sanitation & Waste Team',
        remarks: 'Skip bin hauled and area disinfected; collection frequency adjusted.',
        timestamp: '2026-12-03T11:30:00+08:00',
      },
    ],
  },
  {
    id: 'BC-2026-0110',
    referenceNumber: 'BC-2026-0110',
    residentId: 'usr-res-pending-2',
    residentName: 'Carlo Mendoza',
    residentEmail: 'carlo.mendoza@pnc.edu.ph',
    category: 'Infrastructure',
    description:
      'Cracked pedestrian footbridge guardrail near Brgy. Banay-banay market alley posing safety risk to evening pedestrians.',
    location: {
      lat: 14.2669,
      lng: 121.1204,
      barangay: 'Brgy. Banay-banay',
      landmark: 'Banay-banay Market Footbridge',
    },
    photoDataUrl: generateEvidencePhotoDataUrl(
      'Infrastructure',
      'Guardrail Damage - Banay-banay',
      'Brgy. Banay-banay'
    ),
    photoName: 'banay_guardrail.jpg',
    authenticity: 'Pending Review',
    status: 'Submitted',
    assignedPersonnel: '',
    remarks: '',
    closureReason: '',
    createdAt: '2026-12-05T14:15:00+08:00',
    updatedAt: '2026-12-05T14:15:00+08:00',
    resolvedAt: null,
    history: [
      {
        action: 'Submitted',
        status: 'Submitted',
        actor: 'Carlo Mendoza',
        remarks: 'Concern submitted and tagged on Cabuyao map.',
        timestamp: '2026-12-05T14:15:00+08:00',
      },
    ],
  },
];
