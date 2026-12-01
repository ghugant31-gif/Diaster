import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Eye,
  EyeOff,
  Film,
  Pause,
  Play,
  RotateCcw,
  ScanSearch,
} from 'lucide-react';
import type {
  DetectedObject,
  DetectionCategory,
  DisasterIncidentAssessment,
  PlatformSettings,
} from '../types/disaster';

interface DetectionAndVideoPageProps {
  assessment: DisasterIncidentAssessment;
  settings: PlatformSettings;
}

const CATEGORY_COLORS: Record<DetectionCategory, string> = {
  People: '#FBBF24',
  Vehicles: '#38BDF8',
  Buildings: '#F97316',
  Roads: '#FB7185',
  'Flood-Affected Region': '#0EA5E9',
  'Damaged Infrastructure': '#EF4444',
};

export const DetectionAndVideoPage: React.FC<DetectionAndVideoPageProps> = ({
  assessment,
  settings,
}) => {
  const [subTab, setSubTab] = useState<'frame' | 'video'>(
    assessment.mediaType === 'drone_video' ? 'video' : 'frame'
  );
  const [showBoxes, setShowBoxes] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<'All' | DetectionCategory>(
    'All'
  );
  const [selectedDetectionId, setSelectedDetectionId] = useState<string | null>(
    assessment.detections[0]?.id ?? null
  );

  // Video / Animated Flyover state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const durationSec = 10;

  const filteredDetections = useMemo(() => {
    return assessment.detections.filter((d) => {
      if (d.confidence < settings.confidenceThreshold) return false;
      if (selectedCategory !== 'All' && d.category !== selectedCategory) return false;
      return true;
    });
  }, [assessment.detections, selectedCategory, settings.confidenceThreshold]);

  const categoryCounts = useMemo(() => {
    const aboveThreshold = assessment.detections.filter(
      (d) => d.confidence >= settings.confidenceThreshold
    );
    const counts: Record<'All' | DetectionCategory, number> = {
      All: aboveThreshold.length,
      People: 0,
      Vehicles: 0,
      Buildings: 0,
      Roads: 0,
      'Flood-Affected Region': 0,
      'Damaged Infrastructure': 0,
    };
    for (const det of aboveThreshold) {
      counts[det.category] = (counts[det.category] ?? 0) + 1;
    }
    return counts;
  }, [assessment.detections, settings.confidenceThreshold]);

  // Animate simulated flyover clock when playing in Annotated Video tab
  useEffect(() => {
    if (!isPlaying || subTab !== 'video') return;
    if (assessment.mediaType === 'drone_video' && videoRef.current) return;

    const timer = window.setInterval(() => {
      setCurrentTimeSec((prev) => {
        const next = prev + 0.1;
        return next >= durationSec ? 0 : Number(next.toFixed(1));
      });
    }, 100);
    return () => window.clearInterval(timer);
  }, [isPlaying, subTab, assessment.mediaType]);

  const handleTogglePlay = () => {
    if (assessment.mediaType === 'drone_video' && videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play().catch(() => undefined);
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
      return;
    }
    setIsPlaying((prev) => !prev);
  };

  const handleDownloadAnnotatedPng = async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1280;
    canvas.height = 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const drawOverlay = () => {
      for (const det of filteredDetections) {
        const color = CATEGORY_COLORS[det.category] ?? '#F97316';
        const x = det.bbox.x * canvas.width;
        const y = det.bbox.y * canvas.height;
        const w = det.bbox.width * canvas.width;
        const h = det.bbox.height * canvas.height;

        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.strokeRect(x, y, w, h);

        const labelText = `${det.category} (${Math.round(det.confidence * 100)}%)`;
        ctx.font = 'bold 14px sans-serif';
        const textWidth = ctx.measureText(labelText).width;
        ctx.fillStyle = color;
        ctx.fillRect(x, Math.max(0, y - 22), textWidth + 12, 22);
        ctx.fillStyle = '#060911';
        ctx.fillText(labelText, x + 6, Math.max(15, y - 6));
      }

      ctx.fillStyle = 'rgba(6, 9, 17, 0.85)';
      ctx.fillRect(12, canvas.height - 36, 520, 26);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '12px monospace';
      ctx.fillText(
        `DisasterX · ${assessment.id} · ${assessment.dataOrigin} · ${assessment.analyzedAt}`,
        20,
        canvas.height - 19
      );

      const link = document.createElement('a');
      link.download = `${assessment.id}_annotated.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    };

    if (assessment.mediaType === 'drone_video' && videoRef.current) {
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      drawOverlay();
    } else {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        drawOverlay();
      };
      img.src = assessment.mediaUrl;
    }
  };

  const handleDownloadAnnotatedVideoJson = () => {
    const payload = {
      incidentId: assessment.id,
      dataOrigin: assessment.dataOrigin,
      fileName: assessment.fileName,
      frameRateFps: 30,
      durationSec,
      detections: filteredDetections.map((d) => ({
        id: d.id,
        category: d.category,
        label: d.label,
        confidence: d.confidence,
        timestampSec: d.timestampSec,
        bbox: d.bbox,
        coordinates: d.latitude && d.longitude ? [d.latitude, d.longitude] : null,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${assessment.id}_annotated_video_tracks.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const activeDetection: DetectedObject | undefined =
    filteredDetections.find((d) => d.id === selectedDetectionId) ?? filteredDetections[0];

  // Subtle horizontal pan offset during simulated drone flyover playback
  const panShiftPct =
    subTab === 'video' && assessment.mediaType !== 'drone_video'
      ? Math.sin((currentTimeSec / durationSec) * Math.PI * 2) * 2.5
      : 0;

  return (
    <div className="space-y-6">
      {/* Header & Mode Switch */}
      <section className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800/90 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={subTab === 'frame'}
            onClick={() => setSubTab('frame')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
              subTab === 'frame'
                ? 'bg-orange-600 text-white shadow-xs'
                : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600'
            }`}
          >
            <ScanSearch aria-hidden="true" className="w-4 h-4" />
            <span>Object Detection Results</span>
          </button>
          <button
            type="button"
            aria-pressed={subTab === 'video'}
            onClick={() => setSubTab('video')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
              subTab === 'video'
                ? 'bg-orange-600 text-white shadow-xs'
                : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600'
            }`}
          >
            <Film aria-hidden="true" className="w-4 h-4" />
            <span>Annotated Video Analysis</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowBoxes((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
          >
            {showBoxes ? (
              <Eye className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" aria-hidden="true" />
            ) : (
              <EyeOff className="w-3.5 h-3.5 text-slate-600 dark:text-slate-400" aria-hidden="true" />
            )}
            <span>{showBoxes ? 'Hide Boxes' : 'Show Boxes'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadAnnotatedPng}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <span>Download Annotated Frame</span>
          </button>
          {subTab === 'video' && (
            <button
              type="button"
              onClick={handleDownloadAnnotatedVideoJson}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
              <span>Export Video Track JSON</span>
            </button>
          )}
        </div>
      </section>

      {/* Category Filter Strip */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            'All',
            'People',
            'Vehicles',
            'Buildings',
            'Roads',
            'Flood-Affected Region',
            'Damaged Infrastructure',
          ] as const
        ).map((cat) => {
          const active = selectedCategory === cat;
          const count = categoryCounts[cat];
          return (
            <button
              key={cat}
              type="button"
              aria-pressed={active}
              onClick={() => setSelectedCategory(cat)}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                active
                  ? 'bg-slate-900 dark:bg-orange-600 text-white border-slate-900 dark:border-orange-500'
                  : 'bg-white dark:bg-[#0D1424] text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/80'
              }`}
            >
              {cat !== 'All' && (
                <span
                  aria-hidden="true"
                  className="w-2.5 h-2.5 rounded-xs"
                  style={{ backgroundColor: CATEGORY_COLORS[cat] }}
                />
              )}
              <span>{cat}</span>
              <span className="font-mono text-[11px] tabular-nums">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Main Viewport + Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Annotated Frame / Video Canvas */}
        <section className="xl:col-span-2 bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800/90 rounded-xl p-4 space-y-3 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
            <span>
              {assessment.dataOrigin} · {assessment.fileName}
            </span>
            <span className="font-mono tabular-nums">
              Threshold ≥ {Math.round(settings.confidenceThreshold * 100)}% ·{' '}
              {filteredDetections.length} detections
            </span>
          </div>

          <div
            data-testid="detection-viewport"
            className="relative aspect-video rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950"
          >
            <div
              className="relative w-full h-full transition-transform duration-150"
              style={{
                transform: `translateX(${panShiftPct}%) scale(${subTab === 'video' ? 1.06 : 1})`,
              }}
            >
              {assessment.mediaType === 'drone_video' ? (
                <video
                  ref={videoRef}
                  src={assessment.mediaUrl}
                  playsInline
                  onTimeUpdate={(e) =>
                    setCurrentTimeSec(Number(e.currentTarget.currentTime.toFixed(1)))
                  }
                  onEnded={() => setIsPlaying(false)}
                  className="w-full h-full object-contain bg-black"
                />
              ) : (
                <img
                  src={assessment.mediaUrl}
                  alt={`Annotated aerial frame for ${assessment.title}`}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              )}

              {/* Bounding Box Overlay Layer */}
              {showBoxes &&
                filteredDetections.map((det) => {
                  const color = CATEGORY_COLORS[det.category];
                  const isSelected = activeDetection?.id === det.id;
                  return (
                    <button
                      key={det.id}
                      type="button"
                      onClick={() => setSelectedDetectionId(det.id)}
                      aria-label={`Select detection ${det.label}`}
                      style={{
                        left: `${det.bbox.x * 100}%`,
                        top: `${det.bbox.y * 100}%`,
                        width: `${det.bbox.width * 100}%`,
                        height: `${det.bbox.height * 100}%`,
                        borderColor: color,
                        backgroundColor: isSelected ? `${color}26` : `${color}12`,
                      }}
                      className={`absolute border-2 rounded-xs transition-all cursor-pointer text-left focus:outline-none ${
                        isSelected ? 'ring-2 ring-white z-20' : 'z-10 hover:z-20'
                      }`}
                    >
                      <span
                        style={{ backgroundColor: color }}
                        className="absolute -top-5 left-0 px-1.5 py-0.5 text-[10px] font-semibold text-slate-950 whitespace-nowrap rounded-t-xs leading-tight"
                      >
                        {det.category} · {Math.round(det.confidence * 100)}%
                      </span>
                    </button>
                  );
                })}
            </div>

            {/* Timestamp Telemetry Overlay in Video Mode */}
            {subTab === 'video' && (
              <div className="absolute bottom-3 left-3 right-3 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border border-slate-200 dark:border-slate-700 shadow-md rounded-lg px-3 py-2 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    className="p-1.5 rounded-md bg-orange-600 hover:bg-orange-700 text-white cursor-pointer"
                    aria-label={isPlaying ? 'Pause video' : 'Play video'}
                  >
                    {isPlaying ? (
                      <Pause className="w-3.5 h-3.5" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setCurrentTimeSec(0);
                      if (videoRef.current) videoRef.current.currentTime = 0;
                    }}
                    className="p-1.5 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 cursor-pointer"
                    aria-label="Reset playback"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-mono text-xs text-slate-900 dark:text-white tabular-nums">
                    t = {currentTimeSec.toFixed(1)}s / {durationSec.toFixed(1)}s
                  </span>
                </div>
                <span className="text-[11px] text-slate-600 dark:text-slate-400 hidden sm:inline">
                  {assessment.mediaType === 'drone_video'
                    ? 'Uploaded Drone Video Feed'
                    : 'Simulated Drone Flyover Track from Active Frame'}
                </span>
              </div>
            )}
          </div>
        </section>

        {/* Right: Selected Detection & List */}
        <section className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800/90 rounded-xl p-4 flex flex-col gap-4 max-h-[540px] shadow-xs">
          {activeDetection ? (
            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-orange-700 dark:text-orange-400">
                  {activeDetection.category}
                </span>
                <span className="font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                  {Math.round(activeDetection.confidence * 100)}% conf
                </span>
              </div>
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                {activeDetection.label}
              </h3>
              <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                <div>
                  <span className="text-slate-600 dark:text-slate-400">Damage Tier</span>
                  <p className="text-slate-900 dark:text-slate-100 font-medium">
                    {activeDetection.damageLevel}
                  </p>
                </div>
                <div>
                  <span className="text-slate-600 dark:text-slate-400">Timestamp</span>
                  <p className="font-mono text-slate-900 dark:text-slate-100 tabular-nums">
                    {activeDetection.timestampSec.toFixed(1)}s
                  </p>
                </div>
                <div>
                  <span className="text-slate-600 dark:text-slate-400">Geo Coordinate</span>
                  <p className="font-mono text-slate-800 dark:text-slate-200 tabular-nums">
                    {activeDetection.latitude?.toFixed(5) ?? '—'},{' '}
                    {activeDetection.longitude?.toFixed(5) ?? '—'}
                  </p>
                </div>
                <div>
                  <span className="text-slate-600 dark:text-slate-400">Est. Error</span>
                  <p className="font-mono text-emerald-700 dark:text-emerald-400 tabular-nums font-medium">
                    ±{activeDetection.positionalErrorM ?? '—'}m
                  </p>
                </div>
              </div>
              {activeDetection.notes && (
                <p className="text-xs text-slate-700 dark:text-slate-300 pt-1 border-t border-slate-200 dark:border-slate-800">
                  {activeDetection.notes}
                </p>
              )}
            </div>
          ) : null}

          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
            {filteredDetections.map((det) => {
              const selected = activeDetection?.id === det.id;
              return (
                <button
                  key={det.id}
                  type="button"
                  onClick={() => setSelectedDetectionId(det.id)}
                  className={`w-full text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-orange-50 dark:bg-orange-500/15 border-orange-400 dark:border-orange-500/50'
                      : 'bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-900 dark:text-white truncate pr-2">
                      {det.label}
                    </span>
                    <span className="font-mono text-slate-600 dark:text-slate-400 tabular-nums shrink-0">
                      {Math.round(det.confidence * 100)}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400 mt-1">
                    <span>{det.category}</span>
                    <span>{det.damageLevel}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
