import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BatteryCharging,
  Eye,
  Filter,
  MapPin,
  Pause,
  Play,
  Radio,
  RefreshCw,
  Signal,
} from 'lucide-react';
import type { DisasterIncidentAssessment, DisasterType, PageId } from '../types/disaster';

interface MonitoringPageProps {
  incidents: DisasterIncidentAssessment[];
  activeIncidentId: string;
  onSelectIncident: (id: string) => void;
  onNavigate: (page: PageId) => void;
}

type UnitStatus = 'En Route' | 'On Station' | 'Airborne Recon' | 'Staged Ready';

interface SimulatedEmergencyUnit {
  id: string;
  callsign: string;
  unitType: string;
  sector: string;
  status: UnitStatus;
  etaMin: number;
  batteryPct: number;
  signalDbm: number;
  lastHeartbeat: string;
}

const INITIAL_SIMULATED_UNITS: SimulatedEmergencyUnit[] = [
  {
    id: 'unit-alpha-2',
    callsign: 'Rescue Boat Alpha-2',
    unitType: 'Swiftwater Rescue',
    sector: 'Coastal Sector Alpha',
    status: 'En Route',
    etaMin: 6,
    batteryPct: 88,
    signalDbm: -64,
    lastHeartbeat: 'Just now',
  },
  {
    id: 'unit-eagle-4',
    callsign: 'UAV Recon Eagle-4',
    unitType: 'Thermal Quadrotor',
    sector: 'Coastal Sector Alpha',
    status: 'Airborne Recon',
    etaMin: 0,
    batteryPct: 71,
    signalDbm: -58,
    lastHeartbeat: 'Just now',
  },
  {
    id: 'unit-med-1',
    callsign: 'Medical Rapid M-1',
    unitType: 'Mobile Triage Rig',
    sector: 'Metro Fault Sector B4',
    status: 'On Station',
    etaMin: 0,
    batteryPct: 94,
    signalDbm: -61,
    lastHeartbeat: 'Just now',
  },
  {
    id: 'unit-drone-9',
    callsign: 'Structural Drone D-9',
    unitType: 'LiDAR Mapping UAV',
    sector: 'Bay Harbor Terminal',
    status: 'Staged Ready',
    etaMin: 4,
    batteryPct: 97,
    signalDbm: -69,
    lastHeartbeat: 'Just now',
  },
];

const STATUS_CYCLE: UnitStatus[] = [
  'En Route',
  'On Station',
  'Airborne Recon',
  'Staged Ready',
];

const UNIT_STATUS_BADGE: Record<UnitStatus, string> = {
  'En Route':
    'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/40',
  'On Station':
    'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/40',
  'Airborne Recon':
    'bg-sky-50 text-sky-800 border-sky-300 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/40',
  'Staged Ready':
    'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
};

export const MonitoringPage: React.FC<MonitoringPageProps> = ({
  incidents,
  activeIncidentId,
  onSelectIncident,
  onNavigate,
}) => {
  const [typeFilter, setTypeFilter] = useState<'All' | DisasterType>('All');
  const [liveStreamActive, setLiveStreamActive] = useState(true);
  const [streamTick, setStreamTick] = useState(1);
  const [units, setUnits] = useState<SimulatedEmergencyUnit[]>(INITIAL_SIMULATED_UNITS);
  const [telemetryLog, setTelemetryLog] = useState<string[]>([
    'WS Frame #001 · Connected to simulated field unit telemetry bus (DEMO DATA)',
  ]);

  const advanceTelemetryTick = useCallback(() => {
    setStreamTick((prevTick) => {
      const nextTick = prevTick + 1;
      const targetIdx = nextTick % INITIAL_SIMULATED_UNITS.length;
      const nowLabel = new Date().toLocaleTimeString();

      setUnits((prevUnits) =>
        prevUnits.map((unit, idx) => {
          const nextBattery = Math.max(24, unit.batteryPct - (idx === targetIdx ? 1 : 0));
          const signalShift = ((nextTick + idx) % 5) - 2;
          const nextSignal = Math.min(-50, Math.max(-88, unit.signalDbm + signalShift));
          const nextEta =
            unit.status === 'En Route' ? Math.max(1, unit.etaMin - 1) : unit.etaMin;
          const nextStatus =
            idx === targetIdx
              ? STATUS_CYCLE[(STATUS_CYCLE.indexOf(unit.status) + 1) % STATUS_CYCLE.length]
              : unit.status;

          return {
            ...unit,
            status: nextStatus,
            etaMin: nextStatus === 'En Route' && nextEta === 0 ? 5 : nextEta,
            batteryPct: nextBattery,
            signalDbm: nextSignal,
            lastHeartbeat: nowLabel,
          };
        })
      );

      const rotatedUnit = INITIAL_SIMULATED_UNITS[targetIdx];
      setTelemetryLog((prevLog) => [
        `WS Frame #${String(nextTick).padStart(3, '0')} · ${rotatedUnit.callsign} telemetry updated @ ${nowLabel} (DEMO DATA)`,
        ...prevLog.slice(0, 3),
      ]);

      return nextTick;
    });
  }, []);

  useEffect(() => {
    if (!liveStreamActive) return;
    const interval = window.setInterval(advanceTelemetryTick, 2500);
    return () => window.clearInterval(interval);
  }, [liveStreamActive, advanceTelemetryTick]);

  const filtered = useMemo(
    () =>
      incidents.filter((inc) => typeFilter === 'All' || inc.disasterType === typeFilter),
    [incidents, typeFilter]
  );

  return (
    <div className="space-y-6">
      <section className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800/90 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Multi-Sector Disaster Monitoring
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Monitor active assessment feeds across flood, earthquake, and cyclone
            corridors. Demo datasets and simulated telemetry streams are explicitly
            labeled; real satellite or drone frames appear only after upload.
          </p>
        </div>

        <div
          className="flex items-center gap-2 flex-wrap"
          role="group"
          aria-label="Filter monitoring sectors by disaster type"
        >
          <Filter
            className="w-4 h-4 text-slate-500 dark:text-slate-400"
            aria-hidden="true"
          />
          {(
            ['All', 'Flood', 'Earthquake', 'Cyclone', 'Landslide', 'Urban Fire'] as const
          ).map((dtype) => (
            <button
              key={dtype}
              type="button"
              onClick={() => setTypeFilter(dtype)}
              aria-pressed={typeFilter === dtype}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                typeFilter === dtype
                  ? 'bg-orange-600 text-white border-orange-600 shadow-xs'
                  : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:border-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {dtype}
            </button>
          ))}
        </div>
      </section>

      {/* Live Simulated Emergency Unit Telemetry Stream */}
      <section
        aria-label="Simulated Field Unit Telemetry Stream"
        className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800/90 rounded-xl p-5 space-y-4 shadow-xs"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                <span
                  aria-hidden="true"
                  className={`w-2 h-2 rounded-full ${
                    liveStreamActive
                      ? 'bg-emerald-500 animate-pulse'
                      : 'bg-slate-400 dark:bg-slate-600'
                  }`}
                />
                <span>{liveStreamActive ? 'Live Stream Active' : 'Stream Paused'}</span>
              </span>
              <span className="text-slate-400 dark:text-slate-600">·</span>
              <span className="font-mono font-semibold text-orange-600 dark:text-orange-400">
                DEMO DATA · SIMULATED STREAM
              </span>
              <span className="text-slate-400 dark:text-slate-600">·</span>
              <span className="font-mono text-slate-600 dark:text-slate-400 tabular-nums">
                Packet #{String(streamTick).padStart(3, '0')}
              </span>
            </div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Active Field Units &amp; Telemetry Feed
            </h3>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setLiveStreamActive((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 transition-colors cursor-pointer"
            >
              {liveStreamActive ? (
                <Pause className="w-3.5 h-3.5 text-orange-500" aria-hidden="true" />
              ) : (
                <Play className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
              )}
              <span>{liveStreamActive ? 'Pause Stream' : 'Resume Stream'}</span>
            </button>
            <button
              type="button"
              onClick={advanceTelemetryTick}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-xs font-medium text-white transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Poll Telemetry</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {units.map((unit) => (
            <div
              key={unit.id}
              className="bg-slate-50 dark:bg-slate-900/75 border border-slate-200 dark:border-slate-800 hover:border-orange-400/60 dark:hover:border-orange-500/50 rounded-xl p-3.5 space-y-2.5 transition-all duration-200"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                    {unit.callsign}
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                    {unit.unitType} · {unit.sector}
                  </p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded border text-[10px] font-semibold whitespace-nowrap ${UNIT_STATUS_BADGE[unit.status]}`}
                >
                  {unit.status}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5 text-[11px] font-mono tabular-nums pt-1 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-1 text-slate-700 dark:text-slate-300">
                  <Signal className="w-3 h-3 text-sky-500 shrink-0" aria-hidden="true" />
                  <span>{unit.signalDbm}dBm</span>
                </div>
                <div className="flex items-center gap-1 text-slate-700 dark:text-slate-300">
                  <BatteryCharging
                    className="w-3 h-3 text-emerald-500 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{unit.batteryPct}%</span>
                </div>
                <div className="text-right text-slate-600 dark:text-slate-400">
                  {unit.etaMin > 0 ? `ETA ${unit.etaMin}m` : 'On Site'}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div
          aria-live="polite"
          className="bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 font-mono text-[11px] text-slate-700 dark:text-slate-300 flex items-center gap-2 overflow-hidden"
        >
          <Activity
            className="w-3.5 h-3.5 text-orange-500 shrink-0"
            aria-hidden="true"
          />
          <span className="truncate">{telemetryLog[0]}</span>
        </div>
      </section>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3 shadow-xs">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            No active monitoring feeds match the &ldquo;{typeFilter}&rdquo; disaster
            filter.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('upload')}
            className="px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-xs font-medium text-white cursor-pointer"
          >
            Upload New Imagery for {typeFilter}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {filtered.map((inc) => {
            const isSelected = inc.id === activeIncidentId;
            return (
              <article
                key={inc.id}
                className={`bg-white dark:bg-[#0D1424] border rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 shadow-xs ${
                  isSelected
                    ? 'border-orange-500 ring-1 ring-orange-500/35'
                    : 'border-slate-200 dark:border-slate-800/90 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="relative aspect-video bg-slate-900 overflow-hidden">
                  {inc.mediaType === 'drone_video' ? (
                    <video
                      src={inc.mediaUrl}
                      muted
                      playsInline
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <img
                      src={inc.mediaUrl}
                      alt={`${inc.title} aerial feed`}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  )}
                  <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-orange-300">
                      {inc.dataOrigin}
                    </span>
                    <span className="font-mono text-slate-100 tabular-nums">
                      {inc.georeferencing.latitude.toFixed(4)},{' '}
                      {inc.georeferencing.longitude.toFixed(4)}
                    </span>
                  </div>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Radio
                          className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400"
                          aria-hidden="true"
                        />
                        <span>{inc.sector}</span>
                      </span>
                      <span className="font-semibold text-red-600 dark:text-red-400">
                        {inc.severity}
                      </span>
                    </div>
                    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                      {inc.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                      {inc.executiveSummary}
                    </p>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg py-2 px-1">
                        <p className="text-[11px] text-slate-600 dark:text-slate-400">
                          People
                        </p>
                        <p className="font-mono text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                          {inc.detectedPeopleCount}
                        </p>
                      </div>
                      <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg py-2 px-1">
                        <p className="text-[11px] text-slate-600 dark:text-slate-400">
                          Damaged
                        </p>
                        <p className="font-mono text-sm font-semibold text-red-600 dark:text-red-400 tabular-nums">
                          {inc.damagedBuildingsCount}
                        </p>
                      </div>
                      <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg py-2 px-1">
                        <p className="text-[11px] text-slate-600 dark:text-slate-400">
                          Geo Err
                        </p>
                        <p className="font-mono text-sm font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {inc.georeferencing.meanPositionalErrorM}m
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectIncident(inc.id);
                          onNavigate('detection');
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-xs font-medium text-white transition-colors cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Inspect Pipeline</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectIncident(inc.id);
                          onNavigate('map');
                        }}
                        className="px-3 py-2 rounded-lg bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                        aria-label={`Locate ${inc.sector} on map`}
                      >
                        <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

