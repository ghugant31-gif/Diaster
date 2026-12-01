import { createInitialDemoIncidents } from '../src/data/demoDataset';
import type { GeoreferenceTelemetry } from '../src/types/disaster';
import { parseJpegExifMetadata } from '../src/utils/exifParser';
import {
  buildDetectionsCsv,
  buildGeoJsonFeatureCollection,
  validateMediaFile,
} from '../src/utils/exportFormats';
import {
  attachGeoCoordinatesToDetections,
  computeGroundSwathMeters,
  evaluatePositionalAccuracy,
  haversineDistanceKm,
  projectNormalizedPixelToGeo,
} from '../src/utils/georeferencing';

const sampleTelemetry: GeoreferenceTelemetry = {
  origin: 'SIMULATED_DEMO',
  latitude: 13.0475,
  longitude: 80.2518,
  altitudeMeters: 120,
  gnssSystem: 'RTK-GNSS',
  satellitesLocked: 16,
  hdop: 0.8,
  cameraYawDeg: 0,
  cameraPitchDeg: 0,
  cameraRollDeg: 0,
  focalLengthMm: 24,
  sensorWidthMm: 23.5,
  sensorHeightMm: 15.6,
  imageWidthPx: 1920,
  imageHeightPx: 1080,
  gsdCmPerPx: 6.1,
  capturedAt: '2026-11-30T14:22:10Z',
  meanPositionalErrorM: 0,
  rmsePositionalErrorM: 0,
  maxPositionalErrorM: 0,
  targetErrorThresholdM: 10,
  accuracyNotes: 'Test telemetry',
};

describe('DisasterX Georeferencing & Export Logic', () => {
  test('center pixel projects accurately back to sensor nadir coordinate', () => {
    const projected = projectNormalizedPixelToGeo(0.5, 0.5, sampleTelemetry);
    expect(projected.latitude).toBe(sampleTelemetry.latitude);
    expect(projected.longitude).toBe(sampleTelemetry.longitude);
    expect(projected.estimatedErrorM).toBeLessThanOrEqual(10);
  });

  test('ground swath and GSD compute positive finite dimensions', () => {
    const swath = computeGroundSwathMeters(sampleTelemetry);
    expect(swath.widthM).toBeGreaterThan(100);
    expect(swath.heightM).toBeGreaterThan(60);
    expect(swath.gsdCmPerPx).toBeGreaterThan(0);
  });

  test('positional accuracy evaluator validates <= 10m project target', () => {
    const passEval = evaluatePositionalAccuracy([3.2, 4.5, 5.1, 6.0], 10);
    expect(passEval.meetsTarget).toBe(true);
    expect(passEval.grade).toBe('High Precision');

    const failEval = evaluatePositionalAccuracy([11.2, 13.4, 15.0], 10);
    expect(failEval.meetsTarget).toBe(false);
    expect(failEval.grade).toBe('Needs Calibration');
  });

  test('haversine distance computes realistic km spacing', () => {
    const dist = haversineDistanceKm(13.0475, 80.2518, 13.056, 80.2426);
    expect(dist).toBeGreaterThan(1.0);
    expect(dist).toBeLessThan(2.0);
  });

  test('EXIF parser safely returns null on non-JPEG buffers', () => {
    const buf = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).buffer;
    expect(parseJpegExifMetadata(buf)).toBeNull();
  });

  test('media file validator enforces channel MIME types and size limits', () => {
    const validImg = validateMediaFile(
      { name: 'frame.jpg', type: 'image/jpeg', size: 1024 * 500 },
      'drone_image'
    );
    expect(validImg.valid).toBe(true);

    const wrongChannel = validateMediaFile(
      { name: 'clip.mp4', type: 'video/mp4', size: 1024 * 500 },
      'satellite_image'
    );
    expect(wrongChannel.valid).toBe(false);

    const validVideo = validateMediaFile(
      { name: 'flight.mp4', type: 'video/mp4', size: 1024 * 1024 * 10 },
      'drone_video'
    );
    expect(validVideo.valid).toBe(true);
  });

  test('demo incidents integrate detections, georeferencing, 6 agents, and exports cleanly', () => {
    const incidents = createInitialDemoIncidents();
    expect(incidents).toHaveLength(3);

    const flood = incidents[0];
    expect(flood.agentPipeline).toHaveLength(6);
    expect(flood.recommendations.length).toBeGreaterThanOrEqual(2);
    expect(flood.georeferencing.meanPositionalErrorM).toBeLessThanOrEqual(10);

    const csv = buildDetectionsCsv(flood);
    expect(csv).toContain('detection_id,incident_id,data_origin');
    expect(csv).toContain(flood.id);

    const geojson = buildGeoJsonFeatureCollection(flood) as {
      type: string;
      features: unknown[];
    };
    expect(geojson.type).toBe('FeatureCollection');
    expect(geojson.features.length).toBeGreaterThanOrEqual(flood.detections.length);

    const attached = attachGeoCoordinatesToDetections(flood.detections, sampleTelemetry);
    expect(attached).toHaveLength(flood.detections.length);
  });
});
