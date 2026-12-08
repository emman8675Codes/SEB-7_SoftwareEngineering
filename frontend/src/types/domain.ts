export type ActorRole = 'Resident' | 'Barangay Staff' | 'Barangay Admin';

export type VerificationStatus = 'Pending' | 'Verified';

export type ConcernCategory =
  | 'Infrastructure'
  | 'Flooding'
  | 'Garbage'
  | 'Streetlight'
  | 'Peace and Order';

export type WorkflowStatus =
  | 'Submitted'
  | 'Under Review'
  | 'In Progress'
  | 'Resolved'
  | 'Closed';

export type AuthenticityFlag =
  | 'Pending Review'
  | 'Verified'
  | 'Duplicate'
  | 'Invalid';

export interface GeoLocation {
  lat: number;
  lng: number;
  barangay: string;
  landmark: string;
}

export interface ConcernHistoryEntry {
  action: string;
  status: WorkflowStatus;
  actor: string;
  remarks: string;
  timestamp: string;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  contact: string;
  barangay: string;
  address: string;
  role: ActorRole;
  verificationStatus: VerificationStatus;
  verifiedAt: string | null;
  verifiedBy: string | null;
  createdAt: string;
}

export interface ConcernRecord {
  id: string;
  referenceNumber: string;
  residentId: string;
  residentName: string;
  residentEmail: string;
  category: ConcernCategory;
  description: string;
  location: GeoLocation;
  photoDataUrl: string;
  photoName: string;
  authenticity: AuthenticityFlag;
  status: WorkflowStatus;
  assignedPersonnel: string;
  remarks: string;
  closureReason: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  history: ConcernHistoryEntry[];
}

export type TabId = 'submit' | 'track' | 'admin' | 'verify-residents' | 'analytics';

export type ReportType =
  | 'Comprehensive Overview'
  | 'Authenticity & Validity Audit'
  | 'Resolution Time & Trends'
  | 'Barangay Hotspot Summary';
