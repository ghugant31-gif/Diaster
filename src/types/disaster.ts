export type PageId =
  | 'dashboard'
  | 'monitoring'
  | 'upload'
  | 'detection'
  | 'damage'
  | 'georeferencing'
  | 'map'
  | 'agents'
  | 'response'
  | 'reports'
  | 'settings'
  | 'auth';

export type DisasterType =
  'Flood' | 'Earthquake' | 'Cyclone' | 'Landslide' | 'Urban Fire';

export type MediaSourceType = 'satellite_image' | 'drone_image' | 'drone_video';

export type DataOrigin = 'DEMO DATA' | 'LIVE GEMINI AI' | 'USER UPLOAD';

export type DetectionCategory =
  | 'People'
  | 'Vehicles'
  | 'Buildings'
  | 'Roads'
  | 'Flood-Affected Region'
  | 'Damaged Infrastructure';

export type DamageLevel =
  'No Visible Damage' | 'Minor Damage' | 'Moderate Damage' | 'Severe Damage';

export type SeverityRating = 'Low' | 'Moderate' | 'High' | 'Critical';

export interface BoundingBox {
  x: number; // normalized 0..1 left
  y: number; // normalized 0..1 top
  width: number; // normalized 0..1
  height: number; // normalized 0..1
}

export interface DetectedObject {
  id: string;
  category: DetectionCategory;
  label: string;
  confidence: number; // 0..1
  bbox: BoundingBox;
  timestampSec: number; // 0 for static images, >0 for video keyframes
  damageLevel: DamageLevel;
  latitude?: number;
  longitude?: number;
  positionalErrorM?: number;
  notes?: string;
}

export interface DamageAssessmentEntry {
  id: string;
  locationName: string;
  infrastructureType: string;
  damageLevel: DamageLevel;
  estimatedLossIndex: number; // 0..100
  affectedCount: number;
  latitude: number;
  longitude: number;
  summary: string;
}

export interface GeoreferenceTelemetry {
  origin: 'EXIF_MEASURED' | 'USER_SUPPLIED' | 'SIMULATED_DEMO';
  latitude: number;
  longitude: number;
  altitudeMeters: number;
  gnssSystem: string;
  satellitesLocked: number;
  hdop: number;
  cameraYawDeg: number;
  cameraPitchDeg: number;
  cameraRollDeg: number;
  focalLengthMm: number;
  sensorWidthMm: number;
  sensorHeightMm: number;
  imageWidthPx: number;
  imageHeightPx: number;
  gsdCmPerPx: number; // Ground Sample Distance
  capturedAt: string;
  meanPositionalErrorM: number;
  rmsePositionalErrorM: number;
  maxPositionalErrorM: number;
  targetErrorThresholdM: number; // 10m project target
  accuracyNotes: string;
}

export type MapFeatureCategory =
  | 'affected_area'
  | 'detected_person'
  | 'damaged_building'
  | 'blocked_road'
  | 'hospital'
  | 'shelter'
  | 'relief_centre'
  | 'emergency_resource';

export interface MapFeature {
  id: string;
  category: MapFeatureCategory;
  name: string;
  description: string;
  latitude: number;
  longitude: number;
  severity?: SeverityRating;
  status: string;
  capacityOrUnits?: string;
  polygon?: [number, number][]; // for affected areas or blocked road segments
  isDemoData: boolean;
}

export type AgentStatus = 'idle' | 'running' | 'completed' | 'error';

export interface AgentStepState {
  id: number;
  code: string;
  name: string;
  role: string;
  status: AgentStatus;
  progress: number; // 0..100
  durationMs: number;
  currentTask: string;
  inputsReceived: string[];
  outputSummary: string;
  sharedPayload: Record<string, string | number | boolean | string[]>;
}

export type ApprovalStatus =
  | 'Pending Personnel Approval'
  | 'Approved for Dispatch'
  | 'Field Verification Requested'
  | 'Held / Rejected';

export interface EmergencyRecommendation {
  id: string;
  priorityRank: number;
  priorityScore: number; // 0..100
  zoneName: string;
  severity: SeverityRating;
  affectedPopulationEst: number;
  roadAccessibility: 'Clear' | 'Partially Blocked' | 'Severely Blocked';
  nearestAccessibleFacility: string;
  facilityDistanceKm: number;
  suggestedAction: string;
  requiredResources: string[];
  rationale: string;
  approvalStatus: ApprovalStatus;
  approvedBy?: string;
  approvedAt?: string;
}

export interface DisasterIncidentAssessment {
  id: string;
  title: string;
  sector: string;
  disasterType: DisasterType;
  mediaType: MediaSourceType;
  mediaUrl: string;
  fileName: string;
  dataOrigin: DataOrigin;
  severity: SeverityRating;
  analyzedAt: string;
  affectedAreaSqKm: number;
  detectedPeopleCount: number;
  damagedBuildingsCount: number;
  affectedVehiclesCount: number;
  availableResourcesCount: number;
  activeAlertsCount: number;
  executiveSummary: string;
  detections: DetectedObject[];
  damageBreakdown: {
    noVisible: number;
    minor: number;
    moderate: number;
    severe: number;
  };
  damageEntries: DamageAssessmentEntry[];
  georeferencing: GeoreferenceTelemetry;
  mapFeatures: MapFeature[];
  agentPipeline: AgentStepState[];
  recommendations: EmergencyRecommendation[];
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: 'Incident Commander' | 'GIS Analyst' | 'Field Responder' | 'Relief Coordinator';
  organization: string;
  authMode: 'local-server' | 'firebase';
}

export interface SystemHealth {
  status: string;
  geminiConfigured: boolean;
  firebaseConfigured: boolean;
  edgeGpuEndpointConfigured: boolean;
  edgeArchitecture: string;
}

export interface PlatformSettings {
  confidenceThreshold: number; // 0.3..0.95
  targetPositionalErrorM: number; // default 10
  edgeGpuEnabled: boolean;
  edgeNodeTarget:
    'Cloud Gemini 4 Hydrogen' | 'Edge TensorRT (Jetson Orin)' | 'Hybrid Cloud + Edge';
  autoRunAgentsOnUpload: boolean;
  showDemoBanner: boolean;
}
