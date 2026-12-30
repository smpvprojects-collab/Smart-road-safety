export type HazardStatus = 'open' | 'verified' | 'repaired';
export type HazardSeverity = 'high' | 'medium' | 'low';

export interface HazardRecord {
  id: string;
  roadName: string;
  lat: number;
  lng: number;
  severity: HazardSeverity;
  aiConfidence: number;
  status: HazardStatus;
  notes: string;
  photoUrl: string;
  reportedBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface OfflineHazardDraft {
  tempId: string;
  roadName: string;
  lat: number;
  lng: number;
  severity: HazardSeverity;
  aiConfidence: number;
  notes: string;
  createdAt: string;
}

export interface ValidationEntry {
  id: string;
  testLocation: string;
  aiMatchedManual: boolean;
  gpsErrorMeters: number;
  uploadSynced: boolean;
  voiceClarityRating: number;
  riderFeedback: string;
  createdAt: string;
}

export interface VisitorQuery {
  id: string;
  name: string;
  email: string;
  message: string;
  createdAt: string;
}

export interface HealthSummary {
  status: string;
  project: string;
  team: string;
  institution: string;
  counts: {
    hazards: number;
    openOrVerified: number;
    repaired: number;
    validations: number;
    queries: number;
  };
}

export interface AuthStatus {
  configured: boolean;
  source: 'env' | 'claimed' | 'unconfigured';
  teamEmail: string;
}

export interface AuthSession {
  token: string;
  user: {
    email: string;
    teamName: string;
    role: string;
  };
}
