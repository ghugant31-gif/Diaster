import React, { useMemo } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Hospital,
  MapPin,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import type {
  ApprovalStatus,
  AuthUser,
  DisasterIncidentAssessment,
  PageId,
} from '../types/disaster';

interface ResponsePlanningPageProps {
  assessment: DisasterIncidentAssessment;
  authUser: AuthUser | null;
  onUpdateRecommendationStatus: (
    incidentId: string,
    recId: string,
    status: ApprovalStatus
  ) => void;
  onNavigate: (page: PageId) => void;
}

export const ResponsePlanningPage: React.FC<ResponsePlanningPageProps> = ({
  assessment,
  authUser,
  onUpdateRecommendationStatus,
  onNavigate,
}) => {
  const facilities = useMemo(
    () =>
      assessment.mapFeatures.filter(
        (f) =>
          f.category === 'hospital' ||
          f.category === 'shelter' ||
          f.category === 'relief_centre' ||
          f.category === 'emergency_resource'
      ),
    [assessment.mapFeatures]
  );

  return (
    <div className="space-y-6">
      {/* Human-in-the-Loop Decision Support Notice */}
      <section className="bg-orange-50 dark:bg-orange-500/10 border border-orange-200 dark:border-orange-500/30 shadow-xs rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-orange-600 dark:text-orange-400 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 space-y-0.5">
            <p className="font-semibold text-slate-900 dark:text-white">
              Decision Support Only — Authorized Personnel Approval Required
            </p>
            <p className="text-slate-700 dark:text-slate-300 text-xs">
              AI recommendations combine detected damage, population proximity, road
              obstructions, and facility availability. No emergency unit is dispatched
              until signed off by authorized personnel.
            </p>
          </div>
        </div>
        <span className="text-xs font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap shrink-0">
          Operator: {authUser ? `${authUser.name} (${authUser.role})` : 'Guest Observer'}
        </span>
      </section>

      {/* Priority Recommendations */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            High-Priority Zones & Suggested Response Plans
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="text-xs font-medium text-orange-600 dark:text-orange-400 hover:text-orange-700 dark:hover:text-orange-300 cursor-pointer"
          >
            Generate Official Report →
          </button>
        </div>

        <div className="space-y-4">
          {assessment.recommendations.map((rec) => {
            const approved = rec.approvalStatus === 'Approved for Dispatch';
            const rejected = rec.approvalStatus === 'Held / Rejected';
            return (
              <article
                key={rec.id}
                className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800/90 shadow-xs rounded-xl p-5 space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-semibold text-orange-600 dark:text-orange-400 tabular-nums">
                        Priority #{rec.priorityRank} · Score {rec.priorityScore}/100
                      </span>
                      <span className="text-slate-400 dark:text-slate-600">·</span>
                      <span className="font-semibold text-red-600 dark:text-red-400">
                        {rec.severity} Severity
                      </span>
                      <span className="text-slate-400 dark:text-slate-600">·</span>
                      <span className="text-slate-600 dark:text-slate-400">
                        {assessment.dataOrigin}
                      </span>
                    </div>
                    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                      {rec.zoneName}
                    </h3>
                  </div>

                  <div className="text-xs font-semibold">
                    <span
                      className={
                        approved
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : rejected
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-amber-700 dark:text-amber-400'
                      }
                    >
                      Status: {rec.approvalStatus}
                    </span>
                    {rec.approvedBy && (
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 font-normal mt-0.5">
                        Reviewed by {rec.approvedBy}
                      </p>
                    )}
                  </div>
                </div>

                {/* Explainable Factors Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-3 rounded-lg">
                    <p className="text-slate-600 dark:text-slate-400">
                      Est. Affected Population
                    </p>
                    <p className="font-mono text-base font-semibold text-slate-900 dark:text-white tabular-nums mt-1">
                      ~{rec.affectedPopulationEst} people
                    </p>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-3 rounded-lg">
                    <p className="text-slate-600 dark:text-slate-400">
                      Road Accessibility
                    </p>
                    <p className="text-sm font-semibold text-orange-600 dark:text-orange-400 mt-1">
                      {rec.roadAccessibility}
                    </p>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-3 rounded-lg">
                    <p className="text-slate-600 dark:text-slate-400">
                      Nearest Accessible Facility
                    </p>
                    <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 truncate mt-1">
                      {rec.nearestAccessibleFacility}
                    </p>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-3 rounded-lg">
                    <p className="text-slate-600 dark:text-slate-400">
                      Facility Distance
                    </p>
                    <p className="font-mono text-base font-semibold text-slate-900 dark:text-white tabular-nums mt-1">
                      {rec.facilityDistanceKm} km
                    </p>
                  </div>
                </div>

                {/* Suggested Action & Explainable Rationale */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                  <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5 space-y-1.5">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      Suggested Response Plan
                    </p>
                    <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                      {rec.suggestedAction}
                    </p>
                    <p className="text-slate-600 dark:text-slate-400 pt-1">
                      Allocated Resources:{' '}
                      <span className="text-slate-900 dark:text-slate-200 font-medium">
                        {rec.requiredResources.join(' · ')}
                      </span>
                    </p>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5 space-y-1.5">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      AI Explainability & Evidence
                    </p>
                    <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                      {rec.rationale}
                    </p>
                  </div>
                </div>

                {/* Personnel Authorization Actions */}
                <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateRecommendationStatus(
                        assessment.id,
                        rec.id,
                        'Field Verification Requested'
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-500/15 hover:bg-amber-100 dark:hover:bg-amber-500/25 border border-amber-300 dark:border-amber-500/40 text-xs font-medium text-amber-800 dark:text-amber-300 cursor-pointer"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Request Field Verification</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateRecommendationStatus(
                        assessment.id,
                        rec.id,
                        'Held / Rejected'
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-50 dark:bg-red-500/15 hover:bg-red-100 dark:hover:bg-red-500/25 border border-red-200 dark:border-red-500/40 text-xs font-medium text-red-700 dark:text-red-300 cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Hold / Reject</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateRecommendationStatus(
                        assessment.id,
                        rec.id,
                        'Approved for Dispatch'
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Approve for Dispatch</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Nearby Accessible Facilities & Resource Availability */}
      <section className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800/90 shadow-xs rounded-xl p-5">
        <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Hospital className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Nearby Facilities & Staged Emergency Resources
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('map')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-orange-600 dark:text-orange-400 hover:text-orange-700 dark:hover:text-orange-300 cursor-pointer"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>Inspect on Map</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {facilities.map((fac) => (
            <div
              key={fac.id}
              className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5 space-y-1.5 transition-all hover:-translate-y-0.5 hover:border-slate-300 dark:hover:border-slate-700"
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-sky-700 dark:text-sky-400 uppercase tracking-wide">
                  {fac.category.replace('_', ' ')}
                </span>
                <span className="font-mono text-slate-600 dark:text-slate-400 tabular-nums">
                  {fac.latitude.toFixed(4)}, {fac.longitude.toFixed(4)}
                </span>
              </div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {fac.name}
              </p>
              <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                {fac.status}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {fac.description}
              </p>
              {fac.capacityOrUnits && (
                <p className="text-[11px] font-mono text-slate-700 dark:text-slate-300 pt-1">
                  <ClipboardCheck className="w-3 h-3 inline mr-1 text-orange-600 dark:text-orange-400" />
                  {fac.capacityOrUnits}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
