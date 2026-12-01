import React, { useEffect, useState } from 'react';
import {
  Activity,
  Bot,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileBarChart2,
  Layers,
  LayoutDashboard,
  LogIn,
  LogOut,
  Map as MapIcon,
  Menu,
  Moon,
  Radar,
  ScanSearch,
  Settings,
  ShieldAlert,
  Sun,
  UploadCloud,
  X,
} from 'lucide-react';
import type {
  AuthUser,
  DisasterIncidentAssessment,
  PageId,
  SystemHealth,
} from '../types/disaster';
import { OPERATOR_AVATAR_URL } from '../data/demoDataset';
import { SectionErrorBoundary } from './ErrorBoundary';

interface NavItem {
  id: PageId;
  label: string;
  group: 'Operations' | 'Pipeline' | 'Command' | 'System';
  icon: React.ComponentType<{ className?: string }>;
}

export const NAV_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Main Dashboard',
    group: 'Operations',
    icon: LayoutDashboard,
  },
  { id: 'monitoring', label: 'Disaster Monitoring', group: 'Operations', icon: Radar },
  { id: 'upload', label: 'Upload & Analyse', group: 'Pipeline', icon: UploadCloud },
  {
    id: 'detection',
    label: 'Object Detection & Video',
    group: 'Pipeline',
    icon: ScanSearch,
  },
  { id: 'damage', label: 'Damage Assessment', group: 'Pipeline', icon: Layers },
  { id: 'georeferencing', label: 'Georeferencing', group: 'Pipeline', icon: Compass },
  { id: 'map', label: 'Interactive Map', group: 'Command', icon: MapIcon },
  { id: 'agents', label: 'AI Agents Monitoring', group: 'Command', icon: Bot },
  { id: 'response', label: 'Emergency Response', group: 'Command', icon: ShieldAlert },
  { id: 'reports', label: 'Reports & History', group: 'Command', icon: FileBarChart2 },
  { id: 'settings', label: 'Settings', group: 'System', icon: Settings },
  { id: 'auth', label: 'Login & Registration', group: 'System', icon: LogIn },
];

interface NavigationShellProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  incidents: DisasterIncidentAssessment[];
  activeIncident: DisasterIncidentAssessment;
  onSelectIncident: (id: string) => void;
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  mobileMenuOpen: boolean;
  onSetMobileMenuOpen: (open: boolean) => void;
  authUser: AuthUser | null;
  onLogout: () => void;
  systemHealth: SystemHealth;
  children: React.ReactNode;
}

export const NavigationShell: React.FC<NavigationShellProps> = ({
  activePage,
  onNavigate,
  incidents,
  activeIncident,
  onSelectIncident,
  sidebarCollapsed,
  onToggleSidebar,
  mobileMenuOpen,
  onSetMobileMenuOpen,
  authUser,
  onLogout,
  systemHealth,
  children,
}) => {
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document === 'undefined') return true;
    return document.documentElement.classList.contains('dark');
  });

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  const currentNav = NAV_ITEMS.find((item) => item.id === activePage) ?? NAV_ITEMS[0];
  const groups: NavItem['group'][] = ['Operations', 'Pipeline', 'Command', 'System'];

  const handleSelectPage = (page: PageId) => {
    onNavigate(page);
    onSetMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#060911] dark:text-slate-100 flex transition-colors duration-200">
      {/* Mobile backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs lg:hidden"
          onClick={() => onSetMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Collapsible Sidebar wrapped in Error Boundary */}
      <SectionErrorBoundary sectionName="Navigation Sidebar">
        <aside
          aria-label="Primary Navigation"
          className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-white dark:bg-[#0B111E] border-r border-slate-200 dark:border-slate-800/80 transition-all duration-200 lg:static ${
            sidebarCollapsed ? 'lg:w-[72px]' : 'lg:w-[256px]'
          } ${
            mobileMenuOpen
              ? 'translate-x-0 w-[264px]'
              : '-translate-x-full lg:translate-x-0'
          }`}
        >
          {/* Brand Row */}
          <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800/80 shrink-0">
            <button
              type="button"
              onClick={() => handleSelectPage('dashboard')}
              className="flex items-center gap-3 text-left min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 rounded-md cursor-pointer"
              aria-label="DisasterX Home"
            >
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center shrink-0 shadow-xs">
                <Activity className="w-5 h-5 text-white" />
              </div>
              {!sidebarCollapsed && (
                <span className="font-display font-bold text-lg tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
                  DisasterX
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onToggleSidebar}
              className="hidden lg:inline-flex p-1.5 rounded-md text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {sidebarCollapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => onSetMobileMenuOpen(false)}
              className="lg:hidden p-1.5 rounded-md text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              aria-label="Close navigation menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
            {groups.map((group) => {
              const items = NAV_ITEMS.filter((i) => i.group === group);
              return (
                <div key={group}>
                  {!sidebarCollapsed && (
                    <p className="px-2.5 mb-2 text-[11px] font-semibold tracking-wider uppercase text-slate-500 dark:text-slate-400">
                      {group}
                    </p>
                  )}
                  <ul className="space-y-1">
                    {items.map((item) => {
                      const Icon = item.icon;
                      const isActive = activePage === item.id;
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => handleSelectPage(item.id)}
                            aria-current={isActive ? 'page' : undefined}
                            title={sidebarCollapsed ? item.label : undefined}
                            className={`w-full flex items-center gap-3 px-2.5 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 whitespace-nowrap cursor-pointer ${
                              isActive
                                ? 'bg-orange-50 text-orange-700 border border-orange-200 dark:bg-orange-500/15 dark:text-orange-400 dark:border-orange-500/40'
                                : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/70 border border-transparent'
                            } ${sidebarCollapsed ? 'justify-center' : ''}`}
                          >
                            <Icon className="w-4 h-4 shrink-0" />
                            {!sidebarCollapsed && (
                              <span className="truncate">{item.label}</span>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </nav>

          {/* Operator Footer */}
          <div className="p-3 border-t border-slate-200 dark:border-slate-800/80 shrink-0">
            {!sidebarCollapsed ? (
              <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={OPERATOR_AVATAR_URL}
                    alt="Operator profile"
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full object-cover border border-slate-300 dark:border-slate-700 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {authUser ? authUser.name : 'Guest Observer'}
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                      {authUser ? authUser.role : 'Read-Only Demo Access'}
                    </p>
                  </div>
                </div>
                {authUser ? (
                  <button
                    type="button"
                    onClick={onLogout}
                    className="p-1.5 rounded-md text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    aria-label="Sign out"
                    title="Sign out"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSelectPage('auth')}
                    className="p-1.5 rounded-md text-orange-600 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-500/15 transition-colors cursor-pointer"
                    aria-label="Sign in"
                    title="Sign in"
                  >
                    <LogIn className="w-4 h-4" />
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => handleSelectPage(authUser ? 'settings' : 'auth')}
                className="w-full flex justify-center p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Operator account"
                title={authUser ? authUser.name : 'Sign in'}
              >
                <img
                  src={OPERATOR_AVATAR_URL}
                  alt="Operator profile"
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-full object-cover border border-slate-300 dark:border-slate-700"
                />
              </button>
            )}
          </div>
        </aside>
      </SectionErrorBoundary>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation Bar wrapped in Error Boundary */}
        <SectionErrorBoundary sectionName="Command Header">
          <header className="h-16 px-4 lg:px-6 bg-white/95 dark:bg-[#0B111E]/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800/80 flex items-center justify-between gap-4 sticky top-0 z-30 shrink-0">
            {/* Zone 1: Mobile trigger + Breadcrumb Page Title */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => onSetMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Open navigation menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="font-display text-base sm:text-lg font-semibold text-slate-900 dark:text-white truncate">
                  {currentNav.label}
                </h1>
                <p className="hidden sm:block text-xs text-slate-600 dark:text-slate-400 truncate">
                  {activeIncident.sector} · {activeIncident.dataOrigin} ·{' '}
                  {systemHealth.geminiConfigured
                    ? 'Gemini AI Connected'
                    : 'Demo Simulation Ready'}
                </p>
              </div>
            </div>

            {/* Zone 2: Active Incident Switcher */}
            <div className="hidden md:flex items-center gap-2 min-w-0">
              <label
                htmlFor="active-incident-select"
                className="text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap"
              >
                Active Incident
              </label>
              <select
                id="active-incident-select"
                value={activeIncident.id}
                onChange={(e) => onSelectIncident(e.target.value)}
                className="bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-xs rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500 max-w-[260px] truncate"
              >
                {incidents.map((inc) => (
                  <option key={inc.id} value={inc.id}>
                    {inc.id} — {inc.sector} ({inc.dataOrigin})
                  </option>
                ))}
              </select>
            </div>

            {/* Zone 3: Theme Toggle + Single Primary Action */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsDark((prev) => !prev)}
                aria-label={isDark ? 'Switch to light theme' : 'Switch to dark command theme'}
                title={isDark ? 'Switch to light theme' : 'Switch to dark command theme'}
                className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/80 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              >
                {isDark ? (
                  <Sun className="w-4 h-4 text-amber-400" aria-hidden="true" />
                ) : (
                  <Moon className="w-4 h-4 text-slate-700" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={() => handleSelectPage('upload')}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
              >
                <UploadCloud className="w-4 h-4 shrink-0" />
                <span>Upload &amp; Analyse</span>
              </button>
            </div>
          </header>
        </SectionErrorBoundary>

        {/* Page Viewport wrapped in Error Boundary */}
        <div className="flex-1 flex flex-col">
          <SectionErrorBoundary sectionName="Workspace Module" onReset={() => onNavigate('dashboard')}>
            {children}
          </SectionErrorBoundary>
        </div>

        {/* Quiet Operational Footer */}
        <footer className="px-4 lg:px-6 py-3 border-t border-slate-200 dark:border-slate-800/80 text-xs text-slate-600 dark:text-slate-400 flex flex-col sm:flex-row sm:items-center justify-between gap-2 max-w-[1440px] w-full mx-auto">
          <span>DisasterX Assessment &amp; Emergency Response System</span>
          <span>
            Decision Support Platform · Authorized emergency personnel review required
          </span>
        </footer>
      </div>
    </div>
  );
};

