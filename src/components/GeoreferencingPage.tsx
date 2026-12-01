import React, { useMemo } from 'react';
import { Camera, CheckCircle2, Compass, Satellite, Target } from 'lucide-react';
import type { DisasterIncidentAssessment } from '../types/disaster';
import {
  computeGroundSwathMeters,
  evaluatePositionalAccuracy,
} from '../utils/georeferencing';

interface GeoreferencingPageProps {
  assessment: DisasterIncidentAssessment;
}

export const GeoreferencingPage: React.FC<GeoreferencingPageProps> = ({ assessment }) => {
  const geo = assessment.georeferencing;
  const swath = useMemo(() => computeGroundSwathMeters(geo), [geo]);
  const accuracy = useMemo(() => {
    const errors = assessment.detections
      .map((d) => d.positionalErrorM ?? 0)
      .filter((v) => v > 0);
    return evaluatePositionalAccuracy(errors, geo.targetErrorThresholdM);
  }, [assessment.detections, geo.targetErrorThresholdM]);

  const originLabel =
    geo.origin === 'EXIF_MEASURED'
      ? 'MEASURED (EXIF GNSS)'
      : geo.origin === 'USER_SUPPLIED'
        ? 'USER SUPPLIED TELEMETRY'
        : 'SIMULATED DEMO VALUES';

  return (
    <div className="space-y-6">
      {/* Telemetry Origin & Target Header */}
      <section className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800/90 shadow-xs rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs">
            <span
              className={`font-semibold ${
                geo.origin === 'EXIF_MEASURED'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : geo.origin === 'USER_SUPPLIED'
                    ? 'text-sky-700 dark:text-sky-400'
                    : 'text-orange-600 dark:text-orange-400'
              }`}
            >
              {originLabel}
            </span>
            <span className="text-slate-400 dark:text-slate-600">·</span>
            <span className="text-slate-600 dark:text-slate-400 font-mono">
              {geo.capturedAt}
            </span>
          </div>
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Sensor Georeferencing & Positional Accuracy Evaluation
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {geo.accuracyNotes}
          </p>
        </div>

        <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 shrink-0">
          <Target
            className={`w-5 h-5 ${
              accuracy.meetsTarget
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-red-600 dark:text-red-400'
            }`}
          />
          <div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              Project Target ≤ {geo.targetErrorThresholdM}m
            </p>
            <p className="font-mono text-base font-bold text-slate-900 dark:text-white tabular-nums">
              Mean Error: {accuracy.meanErrorM}m ·{' '}
              <span
                className={
                  accuracy.meetsTarget
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-red-600 dark:text-red-400'
                }
              >
                {accuracy.meetsTarget ? 'PASS' : 'EXCEEDS'}
              </span>
            </p>
          </div>
        </div>
      </section>

      {/* 3 Telemetry Pillars: GNSS, Orientation, Camera Intrinsics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* GNSS / Position */}
        <section className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800/90 shadow-xs rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Satellite className="w-4 h-4 text-orange-600 dark:text-orange-400" />
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              GPS / GNSS Navigation Fix
            </h3>
          </div>
          <dl className="grid grid-cols-2 gap-3 text-xs">
            <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-3 rounded-lg">
              <dt className="text-slate-600 dark:text-slate-400">Latitude (WGS84)</dt>
              <dd className="font-mono text-sm font-semibold text-slate-900 dark:text-white tabular-nums mt-1">
                {geo.latitude.toFixed(6)}°
              </dd>
            </div>
            <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-3 rounded-lg">
              <dt className="text-slate-600 dark:text-slate-400">Longitude (WGS84)</dt>
              <dd className="font-mono text-sm font-semibold text-slate-900 dark:text-white tabular-nums mt-1">
                {geo.longitude.toFixed(6)}°
              </dd>
            </div>
            <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-3 rounded-lg">
              <dt className="text-slate-600 dark:text-slate-400">Altitude (AGL)</dt>
              <dd className="font-mono text-sm font-semibold text-slate-900 dark:text-white tabular-nums mt-1">
                {geo.altitudeMeters} m
              </dd>
            </div>
            <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-3 rounded-lg">
              <dt className="text-slate-600 dark:text-slate-400">HDOP / Satellites</dt>
              <dd className="font-mono text-sm font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums mt-1">
                {geo.hdop} / {geo.satellitesLocked} SV
              </dd>
            </div>
          </dl>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Constellation:{' '}
            <span className="text-slate-900 dark:text-slate-200 font-medium">
              {geo.gnssSystem}
            </span>
          </p>
        </section>

        {/* Camera Orientation */}
        <section className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800/90 shadow-xs rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-orange-600 dark:text-orange-400" />
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Camera Orientation (IMU)
            </h3>
          </div>
          <dl className="grid grid-cols-3 gap-2.5 text-xs">
            <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-3 rounded-lg text-center">
              <dt className="text-slate-600 dark:text-slate-400">Yaw</dt>
              <dd className="font-mono text-base font-semibold text-slate-900 dark:text-white tabular-nums mt-1">
                {geo.cameraYawDeg}°
              </dd>
            </div>
            <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-3 rounded-lg text-center">
              <dt className="text-slate-600 dark:text-slate-400">Pitch</dt>
              <dd className="font-mono text-base font-semibold text-slate-900 dark:text-white tabular-nums mt-1">
                {geo.cameraPitchDeg}°
              </dd>
            </div>
            <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-3 rounded-lg text-center">
              <dt className="text-slate-600 dark:text-slate-400">Roll</dt>
              <dd className="font-mono text-base font-semibold text-slate-900 dark:text-white tabular-nums mt-1">
                {geo.cameraRollDeg}°
              </dd>
            </div>
          </dl>
          <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-3 rounded-lg text-xs flex items-center justify-between">
            <span className="text-slate-600 dark:text-slate-400">
              Projected Ground Swath
            </span>
            <span className="font-mono font-medium text-slate-900 dark:text-white tabular-nums">
              {swath.widthM}m × {swath.heightM}m
            </span>
          </div>
        </section>

        {/* Camera Intrinsics */}
        <section className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800/90 shadow-xs rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4 text-orange-600 dark:text-orange-400" />
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Camera Intrinsic Parameters
            </h3>
          </div>
          <dl className="grid grid-cols-2 gap-3 text-xs">
            <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-3 rounded-lg">
              <dt className="text-slate-600 dark:text-slate-400">Focal Length</dt>
              <dd className="font-mono text-sm font-semibold text-slate-900 dark:text-white tabular-nums mt-1">
                {geo.focalLengthMm} mm
              </dd>
            </div>
            <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-3 rounded-lg">
              <dt className="text-slate-600 dark:text-slate-400">Sensor Size</dt>
              <dd className="font-mono text-sm font-semibold text-slate-900 dark:text-white tabular-nums mt-1">
                {geo.sensorWidthMm} × {geo.sensorHeightMm} mm
              </dd>
            </div>
            <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-3 rounded-lg">
              <dt className="text-slate-600 dark:text-slate-400">Resolution</dt>
              <dd className="font-mono text-sm font-semibold text-slate-900 dark:text-white tabular-nums mt-1">
                {geo.imageWidthPx} × {geo.imageHeightPx}
              </dd>
            </div>
            <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-3 rounded-lg">
              <dt className="text-slate-600 dark:text-slate-400">Ground Sample Dist.</dt>
              <dd className="font-mono text-sm font-semibold text-orange-600 dark:text-orange-400 tabular-nums mt-1">
                {swath.gsdCmPerPx} cm/px
              </dd>
            </div>
          </dl>
        </section>
      </div>

      {/* Accuracy Evaluation Panel */}
      <section className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800/90 shadow-xs rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Positional Accuracy Evaluation Panel ({originLabel})
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Evaluates ray-projected object error against the ≤{' '}
              {geo.targetErrorThresholdM}.0m operational requirement.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="w-4 h-4" />
            <span>{accuracy.grade}</span>
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg p-3">
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Mean Positional Error
            </p>
            <p className="font-mono text-xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-1">
              {accuracy.meanErrorM} m
            </p>
          </div>
          <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg p-3">
            <p className="text-xs text-slate-600 dark:text-slate-400">RMSE Error</p>
            <p className="font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
              {accuracy.rmseErrorM} m
            </p>
          </div>
          <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg p-3">
            <p className="text-xs text-slate-600 dark:text-slate-400">Max Edge Error</p>
            <p className="font-mono text-xl font-bold text-amber-700 dark:text-amber-400 tabular-nums mt-1">
              {accuracy.maxErrorM} m
            </p>
          </div>
          <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg p-3">
            <p className="text-xs text-slate-600 dark:text-slate-400">Target Threshold</p>
            <p className="font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
              ≤ {geo.targetErrorThresholdM}.0 m
            </p>
          </div>
        </div>
      </section>

      {/* Georeferenced Detection Table */}
      <section className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800/90 shadow-xs rounded-xl p-5">
        <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-3">
          Detected Objects Projected to Geographic Coordinates
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
                <th className="py-2.5 pr-4 font-medium">Detection Label</th>
                <th className="py-2.5 pr-4 font-medium">Category</th>
                <th className="py-2.5 pr-4 font-medium">Latitude</th>
                <th className="py-2.5 pr-4 font-medium">Longitude</th>
                <th className="py-2.5 pr-4 font-medium text-right">Est. Error</th>
                <th className="py-2.5 font-medium text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80">
              {assessment.detections.map((det) => (
                <tr key={det.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-white">
                    {det.label}
                  </td>
                  <td className="py-2.5 pr-4 text-slate-700 dark:text-slate-300">
                    {det.category}
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums">
                    {det.latitude?.toFixed(6) ?? '—'}
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums">
                    {det.longitude?.toFixed(6) ?? '—'}
                  </td>
                  <td className="py-2.5 pr-4 text-right font-mono text-xs text-emerald-700 dark:text-emerald-400 tabular-nums">
                    ±{det.positionalErrorM ?? '—'} m
                  </td>
                  <td className="py-2.5 text-right font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                    {det.timestampSec > 0
                      ? `+${det.timestampSec.toFixed(1)}s`
                      : 'Static Frame'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
