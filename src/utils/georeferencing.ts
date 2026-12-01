import type { DetectedObject, GeoreferenceTelemetry } from '../types/disaster';

const EARTH_RADIUS_M = 6378137;

export interface AccuracyEvaluation {
  sampleCount: number;
  meanErrorM: number;
  rmseErrorM: number;
  maxErrorM: number;
  targetThresholdM: number;
  meetsTarget: boolean;
  grade: 'High Precision' | 'Within Target' | 'Needs Calibration';
}

export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number(((EARTH_RADIUS_M * c) / 1000).toFixed(3));
}

export function computeGroundSwathMeters(telemetry: GeoreferenceTelemetry): {
  widthM: number;
  heightM: number;
  gsdCmPerPx: number;
} {
  const safeFocal = Math.max(telemetry.focalLengthMm, 1);
  const safeAlt = Math.max(telemetry.altitudeMeters, 10);
  const widthM = (telemetry.sensorWidthMm * safeAlt) / safeFocal;
  const heightM = (telemetry.sensorHeightMm * safeAlt) / safeFocal;
  const pitchFactor =
    1 /
    Math.max(
      Math.cos((Math.min(Math.abs(telemetry.cameraPitchDeg), 65) * Math.PI) / 180),
      0.35
    );
  const effectiveWidthM = widthM * pitchFactor;
  const effectiveHeightM = heightM * pitchFactor;
  const gsdCmPerPx = (effectiveWidthM * 100) / Math.max(telemetry.imageWidthPx, 1);
  return {
    widthM: Number(effectiveWidthM.toFixed(2)),
    heightM: Number(effectiveHeightM.toFixed(2)),
    gsdCmPerPx: Number(gsdCmPerPx.toFixed(2)),
  };
}

export function projectNormalizedPixelToGeo(
  normX: number,
  normY: number,
  telemetry: GeoreferenceTelemetry
): { latitude: number; longitude: number; estimatedErrorM: number } {
  const { widthM, heightM } = computeGroundSwathMeters(telemetry);

  // Offset from image center in meters (x east-right, y north-up before yaw rotation)
  const localEastM = (normX - 0.5) * widthM;
  const localNorthM = (0.5 - normY) * heightM;

  // Apply camera yaw rotation (clockwise from North)
  const yawRad = (telemetry.cameraYawDeg * Math.PI) / 180;
  const eastM = localEastM * Math.cos(yawRad) + localNorthM * Math.sin(yawRad);
  const northM = -localEastM * Math.sin(yawRad) + localNorthM * Math.cos(yawRad);

  const dLat = (northM / EARTH_RADIUS_M) * (180 / Math.PI);
  const dLon =
    (eastM / (EARTH_RADIUS_M * Math.cos((telemetry.latitude * Math.PI) / 180))) *
    (180 / Math.PI);

  // Positional error combines GNSS HDOP baseline + off-nadir obliquity factor
  const radialOffset = Math.hypot(normX - 0.5, normY - 0.5);
  const pitchPenalty = 1 + Math.abs(telemetry.cameraPitchDeg) / 90;
  const baseGnssError = Math.max(1.4, telemetry.hdop * 2.1);
  const estimatedErrorM = Number(
    (baseGnssError * pitchPenalty * (1 + radialOffset * 0.65)).toFixed(2)
  );

  return {
    latitude: Number((telemetry.latitude + dLat).toFixed(6)),
    longitude: Number((telemetry.longitude + dLon).toFixed(6)),
    estimatedErrorM,
  };
}

export function attachGeoCoordinatesToDetections(
  detections: DetectedObject[],
  telemetry: GeoreferenceTelemetry
): DetectedObject[] {
  return detections.map((det) => {
    if (
      typeof det.latitude === 'number' &&
      typeof det.longitude === 'number' &&
      typeof det.positionalErrorM === 'number'
    ) {
      return det;
    }
    const cx = det.bbox.x + det.bbox.width / 2;
    const cy = det.bbox.y + det.bbox.height / 2;
    const projected = projectNormalizedPixelToGeo(cx, cy, telemetry);
    return {
      ...det,
      latitude: projected.latitude,
      longitude: projected.longitude,
      positionalErrorM: projected.estimatedErrorM,
    };
  });
}

export function evaluatePositionalAccuracy(
  errorsM: number[],
  targetThresholdM = 10
): AccuracyEvaluation {
  if (errorsM.length === 0) {
    return {
      sampleCount: 0,
      meanErrorM: 0,
      rmseErrorM: 0,
      maxErrorM: 0,
      targetThresholdM,
      meetsTarget: false,
      grade: 'Needs Calibration',
    };
  }

  const sum = errorsM.reduce((acc, v) => acc + v, 0);
  const sqSum = errorsM.reduce((acc, v) => acc + v * v, 0);
  const meanErrorM = Number((sum / errorsM.length).toFixed(2));
  const rmseErrorM = Number(Math.sqrt(sqSum / errorsM.length).toFixed(2));
  const maxErrorM = Number(Math.max(...errorsM).toFixed(2));
  const meetsTarget = meanErrorM <= targetThresholdM;

  let grade: AccuracyEvaluation['grade'] = 'Needs Calibration';
  if (meanErrorM <= targetThresholdM * 0.6) {
    grade = 'High Precision';
  } else if (meetsTarget) {
    grade = 'Within Target';
  }

  return {
    sampleCount: errorsM.length,
    meanErrorM,
    rmseErrorM,
    maxErrorM,
    targetThresholdM,
    meetsTarget,
    grade,
  };
}
