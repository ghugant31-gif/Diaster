import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import type {
  ApprovalStatus,
  AuthUser,
  DisasterIncidentAssessment,
  PageId,
  PlatformSettings,
  SystemHealth,
} from './types/disaster';
import { createInitialDemoIncidents } from './data/demoDataset';
import { NavigationShell } from './components/NavigationShell';
import { DashboardPage } from './components/DashboardPage';

const MonitoringPage = lazy(() =>
  import('./components/MonitoringPage').then((m) => ({ default: m.MonitoringPage }))
);
const UploadAnalysePage = lazy(() =>
  import('./components/UploadAnalysePage').then((m) => ({
    default: m.UploadAnalysePage,
  }))
);
const DetectionAndVideoPage = lazy(() =>
  import('./components/DetectionAndVideoPage').then((m) => ({
    default: m.DetectionAndVideoPage,
  }))
);
const DamageAssessmentPage = lazy(() =>
  import('./components/DamageAssessmentPage').then((m) => ({
    default: m.DamageAssessmentPage,
  }))
);
const GeoreferencingPage = lazy(() =>
  import('./components/GeoreferencingPage').then((m) => ({
    default: m.GeoreferencingPage,
  }))
);
const TacticalMapView = lazy(() =>
  import('./components/TacticalMapView').then((m) => ({ default: m.TacticalMapView }))
);
const AgentsPage = lazy(() =>
  import('./components/AgentsPage').then((m) => ({ default: m.AgentsPage }))
);
const ResponsePlanningPage = lazy(() =>
  import('./components/ResponsePlanningPage').then((m) => ({
    default: m.ResponsePlanningPage,
  }))
);
const ReportsPage = lazy(() =>
  import('./components/ReportsPage').then((m) => ({ default: m.ReportsPage }))
);
const SettingsPage = lazy(() =>
  import('./components/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const AuthPage = lazy(() =>
  import('./components/AuthPage').then((m) => ({ default: m.AuthPage }))
);

const DEFAULT_SETTINGS: PlatformSettings = {
  confidenceThreshold: 0.5,
  targetPositionalErrorM: 10,
  edgeGpuEnabled: true,
  edgeNodeTarget: 'Cloud Gemini 4 Hydrogen',
  autoRunAgentsOnUpload: true,
  showDemoBanner: true,
};

function PageSuspenseFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4 shadow-xs animate-pulse"
    >
      <div className="h-5 w-48 rounded bg-slate-200 dark:bg-slate-800" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="h-28 rounded-lg bg-slate-100 dark:bg-slate-800/70" />
        <div className="h-28 rounded-lg bg-slate-100 dark:bg-slate-800/70" />
        <div className="h-28 rounded-lg bg-slate-100 dark:bg-slate-800/70" />
      </div>
    </div>
  );
}

export default function App() {
  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [incidents, setIncidents] = useState<DisasterIncidentAssessment[]>(() =>
    createInitialDemoIncidents()
  );
  const [activeIncidentId, setActiveIncidentId] = useState<string>(
    () => incidents[0]?.id ?? 'INC-2026-FL01'
  );
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Auth held strictly in memory (never localStorage)
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);

  const [settings, setSettings] = useState<PlatformSettings>(DEFAULT_SETTINGS);
  const [systemHealth, setSystemHealth] = useState<SystemHealth>({
    status: 'ok',
    geminiConfigured: false,
    firebaseConfigured: false,
    edgeGpuEndpointConfigured: false,
    edgeArchitecture: 'Modular ONNX / TensorRT Edge-Ready Pipeline',
  });

  useEffect(() => {
    const controller = new AbortController();

    Promise.all([
      fetch('/api/health', { signal: controller.signal })
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null),
      fetch('/api/incidents', { signal: controller.signal })
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null),
    ]).then(([healthData, incidentsData]) => {
      if (controller.signal.aborted) return;
      if (healthData) setSystemHealth(healthData);
      if (
        incidentsData?.incidents &&
        Array.isArray(incidentsData.incidents) &&
        incidentsData.incidents.length > 0
      ) {
        setIncidents((prev) => {
          const existingIds = new Set(prev.map((i) => i.id));
          const newOnes = (
            incidentsData.incidents as DisasterIncidentAssessment[]
          ).filter((i) => !existingIds.has(i.id));
          return newOnes.length > 0 ? [...newOnes, ...prev] : prev;
        });
      }
    });

    return () => controller.abort();
  }, []);

  const activeIncident = useMemo(
    () => incidents.find((inc) => inc.id === activeIncidentId) ?? incidents[0],
    [incidents, activeIncidentId]
  );

  const handleAssessmentComplete = useCallback(
    (assessment: DisasterIncidentAssessment) => {
      setIncidents((prev) => [assessment, ...prev]);
      setActiveIncidentId(assessment.id);
      setActivePage('detection');
    },
    []
  );

  const handleUpdateRecommendationStatus = useCallback(
    (incidentId: string, recId: string, status: ApprovalStatus) => {
      const reviewer = authUser
        ? `${authUser.name} (${authUser.role})`
        : 'Authorized Duty Officer (Session)';
      const timestamp = new Date().toISOString();

      setIncidents((prev) =>
        prev.map((inc) => {
          if (inc.id !== incidentId) return inc;
          return {
            ...inc,
            recommendations: inc.recommendations.map((rec) =>
              rec.id === recId
                ? {
                    ...rec,
                    approvalStatus: status,
                    approvedBy: reviewer,
                    approvedAt: timestamp,
                  }
                : rec
            ),
          };
        })
      );

      fetch(
        `/api/incidents/${encodeURIComponent(incidentId)}/recommendations/${encodeURIComponent(recId)}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
          },
          body: JSON.stringify({ status }),
        }
      ).catch(() => undefined);
    },
    [authUser, authToken]
  );

  const handleAuthSuccess = useCallback((user: AuthUser, token: string) => {
    setAuthUser(user);
    setAuthToken(token);
    setActivePage('dashboard');
  }, []);

  const handleLogout = useCallback(() => {
    if (authToken) {
      fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      }).catch(() => undefined);
    }
    setAuthUser(null);
    setAuthToken(null);
  }, [authToken]);

  const handleResetDemoData = useCallback(() => {
    const fresh = createInitialDemoIncidents();
    setIncidents(fresh);
    setActiveIncidentId(fresh[0].id);
    setSettings(DEFAULT_SETTINGS);
  }, []);

  const handleToggleSidebar = useCallback(() => {
    setSidebarCollapsed((c) => !c);
  }, []);

  return (
    <NavigationShell
      activePage={activePage}
      onNavigate={setActivePage}
      incidents={incidents}
      activeIncident={activeIncident}
      onSelectIncident={setActiveIncidentId}
      sidebarCollapsed={sidebarCollapsed}
      onToggleSidebar={handleToggleSidebar}
      mobileMenuOpen={mobileMenuOpen}
      onSetMobileMenuOpen={setMobileMenuOpen}
      authUser={authUser}
      onLogout={handleLogout}
      systemHealth={systemHealth}
    >
      <main
        aria-label="DisasterX Primary Workspace"
        className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto"
      >
        {activePage === 'dashboard' && (
          <DashboardPage
            incidents={incidents}
            activeIncident={activeIncident}
            onSelectIncident={setActiveIncidentId}
            onNavigate={setActivePage}
          />
        )}

        <Suspense fallback={<PageSuspenseFallback />}>
          {activePage === 'monitoring' && (
            <MonitoringPage
              incidents={incidents}
              activeIncidentId={activeIncident.id}
              onSelectIncident={setActiveIncidentId}
              onNavigate={setActivePage}
            />
          )}

          {activePage === 'upload' && (
            <UploadAnalysePage
              systemHealth={systemHealth}
              settings={settings}
              onAssessmentComplete={handleAssessmentComplete}
            />
          )}

          {activePage === 'detection' && (
            <DetectionAndVideoPage assessment={activeIncident} settings={settings} />
          )}

          {activePage === 'damage' && (
            <DamageAssessmentPage assessment={activeIncident} />
          )}

          {activePage === 'georeferencing' && (
            <GeoreferencingPage assessment={activeIncident} />
          )}

          {activePage === 'map' && (
            <section className="space-y-4" aria-labelledby="map-page-heading">
              <div className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800/90 shadow-xs rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2
                    id="map-page-heading"
                    className="font-display text-lg font-semibold text-slate-900 dark:text-white"
                  >
                    Interactive Disaster &amp; Resource Map
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Inspect affected zones, detected persons, damaged structures, blocked
                    roads, hospitals, shelters, relief depots, and staged units.
                  </p>
                </div>
                <span className="text-xs font-semibold text-orange-600 dark:text-orange-400 whitespace-nowrap">
                  {activeIncident.dataOrigin} · {activeIncident.sector}
                </span>
              </div>
              <TacticalMapView
                features={activeIncident.mapFeatures}
                centerLat={activeIncident.georeferencing.latitude}
                centerLon={activeIncident.georeferencing.longitude}
                heightClass="h-[560px]"
                dataOriginLabel={activeIncident.dataOrigin}
                disasterType={activeIncident.disasterType}
              />
            </section>
          )}

          {activePage === 'agents' && (
            <AgentsPage assessment={activeIncident} onNavigate={setActivePage} />
          )}

          {activePage === 'response' && (
            <ResponsePlanningPage
              assessment={activeIncident}
              authUser={authUser}
              onUpdateRecommendationStatus={handleUpdateRecommendationStatus}
              onNavigate={setActivePage}
            />
          )}

          {activePage === 'reports' && (
            <ReportsPage
              incidents={incidents}
              activeIncident={activeIncident}
              onSelectIncident={setActiveIncidentId}
            />
          )}

          {activePage === 'settings' && (
            <SettingsPage
              settings={settings}
              onUpdateSettings={setSettings}
              systemHealth={systemHealth}
              onResetDemoData={handleResetDemoData}
            />
          )}

          {activePage === 'auth' && (
            <AuthPage
              authUser={authUser}
              onAuthSuccess={handleAuthSuccess}
              onLogout={handleLogout}
              firebaseConfigured={systemHealth.firebaseConfigured}
            />
          )}
        </Suspense>
      </main>
    </NavigationShell>
  );
}
