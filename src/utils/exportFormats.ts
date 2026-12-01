import type { DisasterIncidentAssessment, MediaSourceType } from '../types/disaster';

export interface MediaValidationResult {
  valid: boolean;
  mediaType?: MediaSourceType;
  error?: string;
}

const IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/tiff',
]);

const VIDEO_MIME_TYPES = new Set(['video/mp4', 'video/webm', 'video/quicktime']);

const MAX_IMAGE_BYTES = 25 * 1024 * 1024; // 25 MB
const MAX_VIDEO_BYTES = 150 * 1024 * 1024; // 150 MB

export function validateMediaFile(
  file: { name: string; type: string; size: number },
  selectedChannel: MediaSourceType
): MediaValidationResult {
  if (!file || !file.name) {
    return { valid: false, error: 'No file provided.' };
  }

  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const isImageExt = ['jpg', 'jpeg', 'png', 'webp', 'tif', 'tiff'].includes(ext);
  const isVideoExt = ['mp4', 'webm', 'mov'].includes(ext);

  if (selectedChannel === 'drone_video') {
    if (!VIDEO_MIME_TYPES.has(file.type) && !isVideoExt) {
      return {
        valid: false,
        error: 'Drone Video channel requires an MP4, WebM, or MOV video file.',
      };
    }
    if (file.size > MAX_VIDEO_BYTES) {
      return {
        valid: false,
        error: 'Video exceeds the 150 MB client inspection limit.',
      };
    }
    return { valid: true, mediaType: 'drone_video' };
  }

  if (!IMAGE_MIME_TYPES.has(file.type) && !isImageExt) {
    return {
      valid: false,
      error: 'Selected imagery channel requires a JPEG, PNG, WebP, or TIFF image.',
    };
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return {
      valid: false,
      error: 'Image exceeds the 25 MB upload limit.',
    };
  }
  return { valid: true, mediaType: selectedChannel };
}

function escapeCsvCell(value: string | number | undefined): string {
  const str = value === undefined ? '' : String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildDetectionsCsv(assessment: DisasterIncidentAssessment): string {
  const headers = [
    'detection_id',
    'incident_id',
    'data_origin',
    'category',
    'label',
    'confidence',
    'damage_level',
    'timestamp_sec',
    'latitude',
    'longitude',
    'positional_error_m',
    'bbox_x',
    'bbox_y',
    'bbox_w',
    'bbox_h',
    'notes',
  ];

  const rows = assessment.detections.map((d) =>
    [
      d.id,
      assessment.id,
      assessment.dataOrigin,
      d.category,
      d.label,
      d.confidence.toFixed(3),
      d.damageLevel,
      d.timestampSec.toFixed(1),
      d.latitude ?? '',
      d.longitude ?? '',
      d.positionalErrorM ?? '',
      d.bbox.x.toFixed(4),
      d.bbox.y.toFixed(4),
      d.bbox.width.toFixed(4),
      d.bbox.height.toFixed(4),
      d.notes ?? '',
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  return [headers.join(','), ...rows].join('\n');
}

export function buildGeoJsonFeatureCollection(
  assessment: DisasterIncidentAssessment
): Record<string, unknown> {
  const detectionFeatures = assessment.detections
    .filter((d) => typeof d.latitude === 'number' && typeof d.longitude === 'number')
    .map((d) => ({
      type: 'Feature',
      id: d.id,
      properties: {
        featureSource: 'ai_detection',
        dataOrigin: assessment.dataOrigin,
        category: d.category,
        label: d.label,
        confidence: d.confidence,
        damageLevel: d.damageLevel,
        positionalErrorM: d.positionalErrorM ?? null,
        timestampSec: d.timestampSec,
      },
      geometry: {
        type: 'Point',
        coordinates: [d.longitude, d.latitude],
      },
    }));

  const mapFeatures = assessment.mapFeatures.map((mf) => {
    if (mf.polygon && mf.polygon.length >= 3) {
      const ring = mf.polygon.map(([lat, lon]) => [lon, lat]);
      const first = ring[0];
      const last = ring[ring.length - 1];
      if (first[0] !== last[0] || first[1] !== last[1]) {
        ring.push([...first]);
      }
      return {
        type: 'Feature',
        id: mf.id,
        properties: {
          featureSource: 'geospatial_layer',
          category: mf.category,
          name: mf.name,
          status: mf.status,
          severity: mf.severity ?? null,
          isDemoData: mf.isDemoData,
        },
        geometry: {
          type: 'Polygon',
          coordinates: [ring],
        },
      };
    }

    return {
      type: 'Feature',
      id: mf.id,
      properties: {
        featureSource: 'geospatial_layer',
        category: mf.category,
        name: mf.name,
        status: mf.status,
        severity: mf.severity ?? null,
        capacityOrUnits: mf.capacityOrUnits ?? null,
        isDemoData: mf.isDemoData,
      },
      geometry: {
        type: 'Point',
        coordinates: [mf.longitude, mf.latitude],
      },
    };
  });

  return {
    type: 'FeatureCollection',
    metadata: {
      incidentId: assessment.id,
      title: assessment.title,
      disasterType: assessment.disasterType,
      dataOrigin: assessment.dataOrigin,
      analyzedAt: assessment.analyzedAt,
      meanPositionalErrorM: assessment.georeferencing.meanPositionalErrorM,
    },
    features: [...detectionFeatures, ...mapFeatures],
  };
}
