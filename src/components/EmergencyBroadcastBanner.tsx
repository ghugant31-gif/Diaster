import React, { useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  Flame,
  Radio,
  Waves,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import type { DisasterType, PageId, SeverityRating } from '../types/disaster';

export interface BroadcastAlertItem {
  id: string;
  disasterType: DisasterType;
  severity: SeverityRating;
  sector: string;
  headline: string;
  advisory: string;
  issuedAt: string;
  targetIncidentId?: string;
}

const SIMULATED_BROADCAST_PRESETS: Omit<BroadcastAlertItem, 'id' | 'issuedAt'>[] = [
  {
    disasterType: 'Flood',
    severity: 'Critical',
    sector: 'Coastal Sector Alpha',
    headline: 'Flash Flood Surge Advisory — Riverfront Highway Corridor',
    advisory:
      'Simulated tidal telemetry indicates +1.4m water level rise over North Bridge approach. Prioritize swiftwater rescue staging.',
    targetIncidentId: 'INC-2026-FL01',
  },
  {
    disasterType: 'Earthquake',
    severity: 'High',
    sector: 'Metro Fault Sector B4',
    headline: 'M5.1 Aftershock Alert — Multi-Story Structural Exclusion Zone',
    advisory:
      'Simulated seismic array detected strong shaking near Central Metro District. Reroute ambulances to East Arterial.',
    targetIncidentId: 'INC-2026-EQ02',
  },
  {
    disasterType: 'Cyclone',
    severity: 'Critical',
    sector: 'Bay Harbor Terminal',
    headline: 'Cyclone Gust Front 135 km/h — UAV Flight Ceiling Restriction',
    advisory:
      'Simulated anemometer stream reports severe crosswinds at Pier 3. Transition reconnaissance to satellite orthomosaic.',
    targetIncidentId: 'INC-2026-CY03',
  },
];

interface EmergencyBroadcastBannerProps {
  onJumpToIncident?: (incidentId: string) => void;
  onNavigate?: (page: PageId) => void;
}

const HAZARD_ICONS: Record<
  DisasterType,
  React.ComponentType<{ className?: string }>
> = {
  Flood: Waves,
  Earthquake: Zap,
  Cyclone: Wind,
  Landslide: BellRing,
  'Urban Fire': Flame,
};

export const EmergencyBroadcastBanner: React.FC<EmergencyBroadcastBannerProps> = ({
  onJumpToIncident,
  onNavigate,
}) => {
  const [presetIndex, setPresetIndex] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const [acknowledgedIds, setAcknowledgedIds] = useState<Set<string>>(() => new Set());
  const [issuedAt, setIssuedAt] = useState(() => new Date().toLocaleTimeString());

  const activePreset = SIMULATED_BROADCAST_PRESETS[presetIndex];
  const alertId = `bcast-${presetIndex}`;
  const isAcknowledged = acknowledgedIds.has(alertId);
  const HazardIcon = HAZARD_ICONS[activePreset.disasterType] ?? BellRing;

  const handleTriggerBroadcast = (nextIndex?: number) => {
    const resolved =
      typeof nextIndex === 'number'
        ? nextIndex
        : (presetIndex + 1) % SIMULATED_BROADCAST_PRESETS.length;
    setPresetIndex(resolved);
    setDismissed(false);
    setIssuedAt(new Date().toLocaleTimeString());
  };

  const handleAcknowledge = () => {
    setAcknowledgedIds((prev) => {
      const next = new Set(prev);
      next.add(alertId);
      return next;
    });
  };

  if (dismissed) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800/90 text-xs shadow-xs">
        <span className="text-slate-600 dark:text-slate-400 flex items-center gap-2">
          <Radio className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
          <span>Emergency Broadcast Channel muted for this session (DEMO BROADCAST).</span>
        </span>
        <button
          type="button"
          onClick={() => handleTriggerBroadcast(presetIndex)}
          className="px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white font-medium transition-colors cursor-pointer"
        >
          Trigger Emergency Broadcast
        </button>
      </div>
    );
  }

  return (
    <section
      aria-label="Simulated Emergency Broadcast Banner"
      className={`rounded-xl border p-4 transition-all duration-300 shadow-xs ${
        isAcknowledged
          ? 'bg-emerald-50/80 border-emerald-300 dark:bg-emerald-950/25 dark:border-emerald-500/40'
          : 'bg-gradient-to-r from-red-50 via-orange-50/90 to-amber-50/70 border-red-300 dark:from-red-950/60 dark:via-[#160D12] dark:to-orange-950/40 dark:border-red-500/50'
      }`}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div
            className={`relative w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
              isAcknowledged
                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                : 'bg-red-100 text-red-600 dark:bg-red-500/20 dark:text-red-400'
            }`}
          >
            {!isAcknowledged && (
              <span
                aria-hidden="true"
                className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-red-500 animate-ping"
              />
            )}
            <HazardIcon className="w-4 h-4" aria-hidden="true" />
          </div>

          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span
                className={`px-2 py-0.5 rounded font-semibold uppercase tracking-wide ${
                  isAcknowledged
                    ? 'bg-emerald-600 text-white'
                    : 'bg-red-600 text-white'
                }`}
              >
                {isAcknowledged ? 'Acknowledged' : `${activePreset.severity} Broadcast`}
              </span>
              <span className="font-mono font-semibold text-orange-700 dark:text-orange-400">
                DEMO BROADCAST · SIMULATED
              </span>
              <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {issuedAt} · {activePreset.sector}
              </span>
            </div>
            <p className="font-display text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
              {activePreset.headline}
            </p>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              {activePreset.advisory}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleTriggerBroadcast()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 dark:bg-slate-900/90 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
          >
            <Radio className="w-3.5 h-3.5 text-orange-500" aria-hidden="true" />
            <span>Trigger Next Alert</span>
          </button>

          {activePreset.targetIncidentId && onJumpToIncident && (
            <button
              type="button"
              onClick={() => {
                onJumpToIncident(activePreset.targetIncidentId!);
                onNavigate?.('monitoring');
              }}
              className="px-3 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-xs font-medium text-white transition-colors cursor-pointer"
            >
              Inspect Sector
            </button>
          )}

          {!isAcknowledged && (
            <button
              type="button"
              onClick={handleAcknowledge}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-medium text-white transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Acknowledge</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss emergency broadcast"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
};
