import React, { useMemo, useState } from 'react';
import { Building2, ShieldAlert } from 'lucide-react';
import type { DamageLevel, DisasterIncidentAssessment } from '../types/disaster';

interface DamageAssessmentPageProps {
  assessment: DisasterIncidentAssessment;
}

const DAMAGE_STYLES: Record<
  DamageLevel,
  { text: string; bar: string; description: string }
> = {
  'No Visible Damage': {
    text: 'text-emerald-700 dark:text-emerald-400',
    bar: '#10B981',
    description: 'Structures intact; usable for staging or shelter if cleared.',
  },
  'Minor Damage': {
    text: 'text-amber-700 dark:text-amber-400',
    bar: '#F59E0B',
    description: 'Superficial facade or non-structural debris; habitable with caution.',
  },
  'Moderate Damage': {
    text: 'text-orange-600 dark:text-orange-400',
    bar: '#F97316',
    description: 'Partial roof loss, flooding, or lane obstruction; repair required.',
  },
  'Severe Damage': {
    text: 'text-red-600 dark:text-red-400',
    bar: '#EF4444',
    description: 'Structural collapse, deep inundation, or impassable critical corridor.',
  },
};

export const DamageAssessmentPage: React.FC<DamageAssessmentPageProps> = ({
  assessment,
}) => {
  const [filterTier, setFilterTier] = useState<'All' | DamageLevel>('All');

  const tiers = useMemo<{ level: DamageLevel; count: number }[]>(
    () => [
      { level: 'No Visible Damage', count: assessment.damageBreakdown.noVisible },
      { level: 'Minor Damage', count: assessment.damageBreakdown.minor },
      { level: 'Moderate Damage', count: assessment.damageBreakdown.moderate },
      { level: 'Severe Damage', count: assessment.damageBreakdown.severe },
    ],
    [assessment.damageBreakdown]
  );

  const totalClassified = useMemo(
    () =>
      Math.max(
        1,
        tiers.reduce((acc, t) => acc + t.count, 0)
      ),
    [tiers]
  );

  const filteredEntries = useMemo(
    () =>
      assessment.damageEntries.filter(
        (entry) => filterTier === 'All' || entry.damageLevel === filterTier
      ),
    [assessment.damageEntries, filterTier]
  );

  return (
    <div className="space-y-6">
      {/* Executive Damage Summary */}
      <section className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800/90 shadow-xs rounded-xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              <span className="font-semibold text-orange-600 dark:text-orange-400">
                {assessment.dataOrigin}
              </span>
              <span>·</span>
              <span>{assessment.sector}</span>
              <span>·</span>
              <span>{assessment.disasterType}</span>
            </div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white mt-1">
              Infrastructure Damage Classification Summary
            </h2>
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-xs">
            <ShieldAlert className="w-4 h-4 text-red-600 dark:text-red-400" />
            <span className="text-slate-700 dark:text-slate-300">Overall Rating:</span>
            <span className="font-semibold text-red-700 dark:text-red-300">
              {assessment.severity}
            </span>
          </div>
        </div>

        <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          {assessment.executiveSummary}
        </p>

        {/* Stacked Horizontal Distribution Bar */}
        <div className="space-y-2 pt-2">
          <div className="h-3.5 w-full rounded-full overflow-hidden bg-slate-100 dark:bg-slate-900 flex border border-slate-200 dark:border-slate-800">
            {tiers.map((t) => {
              const pct = (t.count / totalClassified) * 100;
              if (pct === 0) return null;
              return (
                <div
                  key={t.level}
                  style={{
                    width: `${pct}%`,
                    backgroundColor: DAMAGE_STYLES[t.level].bar,
                  }}
                  title={`${t.level}: ${t.count}`}
                />
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
            {tiers.map((t) => (
              <span key={t.level} className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-xs"
                  style={{ backgroundColor: DAMAGE_STYLES[t.level].bar }}
                />
                <span>{t.level}:</span>
                <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                  {t.count}
                </span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 4 Damage Tier Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {tiers.map((t) => {
          const style = DAMAGE_STYLES[t.level];
          const pct = Math.round((t.count / totalClassified) * 100);
          return (
            <button
              key={t.level}
              type="button"
              aria-pressed={filterTier === t.level}
              onClick={() =>
                setFilterTier((prev) => (prev === t.level ? 'All' : t.level))
              }
              className={`text-left p-4 rounded-xl border shadow-xs transition-all hover:-translate-y-0.5 cursor-pointer ${
                filterTier === t.level
                  ? 'bg-orange-50 dark:bg-orange-500/15 border-orange-400 dark:border-orange-500/50'
                  : 'bg-white dark:bg-[#0D1424] border-slate-200 dark:border-slate-800/90 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-xs font-semibold ${style.text}`}>{t.level}</span>
                <span className="font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                  {pct}%
                </span>
              </div>
              <p className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-2">
                {t.count}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                {style.description}
              </p>
            </button>
          );
        })}
      </section>

      {/* Affected Locations & Infrastructure Table */}
      <section className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800/90 shadow-xs rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 mb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-orange-600 dark:text-orange-400" />
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Assessed Infrastructure Locations
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                'All',
                'Severe Damage',
                'Moderate Damage',
                'Minor Damage',
                'No Visible Damage',
              ] as const
            ).map((tier) => (
              <button
                key={tier}
                type="button"
                aria-pressed={filterTier === tier}
                onClick={() => setFilterTier(tier)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                  filterTier === tier
                    ? 'bg-orange-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                {tier}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
                <th className="py-2.5 pr-4 font-medium">Affected Location</th>
                <th className="py-2.5 pr-4 font-medium">Infrastructure</th>
                <th className="py-2.5 pr-4 font-medium">Damage Level</th>
                <th className="py-2.5 pr-4 font-medium text-right">Loss Index</th>
                <th className="py-2.5 pr-4 font-medium">Coordinates</th>
                <th className="py-2.5 font-medium">Analysis Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/80">
              {filteredEntries.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-8 text-center text-xs text-slate-600 dark:text-slate-400"
                  >
                    No infrastructure records match the selected "{filterTier}" tier.
                  </td>
                </tr>
              ) : (
                filteredEntries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 pr-4 font-medium text-slate-900 dark:text-white">
                      {entry.locationName}
                    </td>
                    <td className="py-3 pr-4 text-slate-700 dark:text-slate-300">
                      {entry.infrastructureType}
                    </td>
                    <td
                      className={`py-3 pr-4 font-semibold ${DAMAGE_STYLES[entry.damageLevel].text}`}
                    >
                      {entry.damageLevel}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono tabular-nums text-slate-900 dark:text-white">
                      {entry.estimatedLossIndex}/100
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums">
                      {entry.latitude.toFixed(5)}, {entry.longitude.toFixed(5)}
                    </td>
                    <td className="py-3 text-xs text-slate-600 dark:text-slate-400 max-w-md">
                      {entry.summary}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
