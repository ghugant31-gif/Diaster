import React, { useState } from 'react';
import { CheckCircle2, Cpu, Database, RotateCcw, Server } from 'lucide-react';
import type { PlatformSettings, SystemHealth } from '../types/disaster';

interface SettingsPageProps {
  settings: PlatformSettings;
  onUpdateSettings: (next: PlatformSettings) => void;
  systemHealth: SystemHealth;
  onResetDemoData: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  onUpdateSettings,
  systemHealth,
  onResetDemoData,
}) => {
  const [savedNotice, setSavedNotice] = useState('');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedNotice('Pipeline settings updated for current operator session.');
    window.setTimeout(() => setSavedNotice(''), 3000);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <section
        aria-labelledby="integrations-heading"
        className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800/90 shadow-xs rounded-xl p-5 space-y-4"
      >
        <div>
          <h2
            id="integrations-heading"
            className="font-display text-lg font-semibold text-slate-900 dark:text-white"
          >
            Connected Services &amp; System Setup
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            API keys stay safely on the server and are never exposed in the browser.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Server
                  className="w-4 h-4 text-orange-600 dark:text-orange-400"
                  aria-hidden="true"
                />
                Gemini AI Vision
              </span>
              <span
                className={`text-[11px] font-semibold ${
                  systemHealth.geminiConfigured
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-amber-700 dark:text-amber-400'
                }`}
              >
                {systemHealth.geminiConfigured ? 'Connected' : 'Not Configured'}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {systemHealth.geminiConfigured
                ? 'Live aerial image analysis is connected and ready to process uploads.'
                : 'Add GEMINI_API_KEY in your host Secrets panel to turn on live aerial detection.'}
            </p>
          </div>

          <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Database
                  className="w-4 h-4 text-sky-600 dark:text-sky-400"
                  aria-hidden="true"
                />
                Firebase Auth &amp; DB
              </span>
              <span
                className={`text-[11px] font-semibold ${
                  systemHealth.firebaseConfigured
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                {systemHealth.firebaseConfigured ? 'Configured' : 'Built-In Server Auth'}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {systemHealth.firebaseConfigured
                ? 'Firebase project is connected for cloud auth and storage.'
                : 'Accounts run on built-in encrypted server sessions. Connect Firebase anytime for cloud sync.'}
            </p>
          </div>

          <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Cpu
                  className="w-4 h-4 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
                Edge / Embedded GPU
              </span>
              <span className="text-[11px] font-semibold text-sky-700 dark:text-sky-400">
                {systemHealth.edgeGpuEndpointConfigured ? 'Node Linked' : 'Ready'}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Detection requests run behind /api/analyze so field Jetson Orin or TensorRT
              nodes can plug in via EDGE_GPU_ENDPOINT.
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="pipeline-config-heading">
        <form
          onSubmit={handleSave}
          className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800/90 shadow-xs rounded-xl p-5 space-y-5"
        >
          <h3
            id="pipeline-config-heading"
            className="font-display text-base font-semibold text-slate-900 dark:text-white"
          >
            Detection & Edge Inference Parameters
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="conf-slider"
                className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300 mb-2"
              >
                <span>Detection Confidence Threshold</span>
                <span className="font-mono text-orange-600 dark:text-orange-400 font-semibold tabular-nums">
                  {Math.round(settings.confidenceThreshold * 100)}%
                </span>
              </label>
              <input
                id="conf-slider"
                type="range"
                min={0.4}
                max={0.95}
                step={0.05}
                value={settings.confidenceThreshold}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    confidenceThreshold: Number(e.target.value),
                  })
                }
                className="w-full accent-orange-600"
              />
            </div>

            <div>
              <label
                htmlFor="error-target-input"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2"
              >
                Georeferencing Mean Error Target (meters)
              </label>
              <input
                id="error-target-input"
                type="number"
                min={1}
                max={50}
                value={settings.targetPositionalErrorM}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    targetPositionalErrorM: Math.max(1, Number(e.target.value) || 10),
                  })
                }
                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="edge-target-select"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2"
              >
                Inference Execution Target
              </label>
              <select
                id="edge-target-select"
                value={settings.edgeNodeTarget}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    edgeNodeTarget: e.target.value as PlatformSettings['edgeNodeTarget'],
                  })
                }
                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-white"
              >
                <option value="Cloud Gemini 4 Hydrogen">Cloud Gemini 4 Hydrogen</option>
                <option value="Edge TensorRT (Jetson Orin)">
                  Edge TensorRT (Jetson Orin)
                </option>
                <option value="Hybrid Cloud + Edge">Hybrid Cloud + Edge</option>
              </select>
            </div>

            <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg px-4 py-3 gap-3">
              <div>
                <label
                  htmlFor="edge-gpu-tiling-checkbox"
                  className="block text-xs font-medium text-slate-900 dark:text-white cursor-pointer"
                >
                  Edge GPU Pre-Tiling Pipeline
                </label>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  Split large aerial images into smaller tiles when running on an onboard
                  drone computer
                </p>
              </div>
              <input
                id="edge-gpu-tiling-checkbox"
                type="checkbox"
                checked={settings.edgeGpuEnabled}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, edgeGpuEnabled: e.target.checked })
                }
                className="w-4 h-4 accent-orange-600 shrink-0"
              />
            </div>
          </div>

          {savedNotice && (
            <p
              className="text-xs text-emerald-700 dark:text-emerald-400 font-medium flex items-center gap-1.5"
              role="status"
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>{savedNotice}</span>
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onResetDemoData}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset Demo Dataset</span>
            </button>

            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 text-xs sm:text-sm font-medium text-white cursor-pointer"
            >
              Save Configuration
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};
