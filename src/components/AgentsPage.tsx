import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Bot,
  CheckCircle2,
  Loader2,
  Pause,
  Play,
  Share2,
} from 'lucide-react';
import type { DisasterIncidentAssessment, PageId } from '../types/disaster';
import { buildSixAgentPipeline } from '../utils/workflowEngine';

interface AgentsPageProps {
  assessment: DisasterIncidentAssessment;
  onNavigate: (page: PageId) => void;
}

export const AgentsPage: React.FC<AgentsPageProps> = ({ assessment, onNavigate }) => {
  const [replayState, setReplayState] = useState<{
    assessmentId: string;
    replaying: boolean;
    stepLimit: number;
  }>({
    assessmentId: assessment.id,
    replaying: false,
    stepLimit: 6,
  });
  const [selectedAgentId, setSelectedAgentId] = useState<number>(1);
  const [streamActive, setStreamActive] = useState<boolean>(true);
  const [heartbeatCount, setHeartbeatCount] = useState<number>(1);

  const isSameAssessment = replayState.assessmentId === assessment.id;
  const replaying = isSameAssessment ? replayState.replaying : false;
  const stepLimit = isSameAssessment ? replayState.stepLimit : 6;

  useEffect(() => {
    if (!replaying || stepLimit >= 6) return;
    const timer = window.setTimeout(() => {
      setReplayState((prev) => {
        const next = Math.min(6, prev.stepLimit + 1);
        return {
          ...prev,
          stepLimit: next,
          replaying: next < 6,
        };
      });
    }, 650);
    return () => window.clearTimeout(timer);
  }, [replaying, stepLimit]);

  useEffect(() => {
    if (!streamActive) return;
    const interval = window.setInterval(() => {
      setHeartbeatCount((c) => c + 1);
    }, 2500);
    return () => window.clearInterval(interval);
  }, [streamActive]);

  const pipeline = useMemo(
    () =>
      buildSixAgentPipeline({
        disasterType: assessment.disasterType,
        mediaType: assessment.mediaType,
        dataOrigin: assessment.dataOrigin,
        detections: assessment.detections,
        damageBreakdown: assessment.damageBreakdown,
        georeferencing: assessment.georeferencing,
        recommendations: assessment.recommendations,
        activeStepLimit: stepLimit,
      }),
    [assessment, stepLimit]
  );

  const selectedAgent = pipeline.find((a) => a.id === selectedAgentId) ?? pipeline[0];
  const simulatedLatencyMs = 42 + ((heartbeatCount * 7) % 19);
  const simulatedThroughput = (18.4 + ((heartbeatCount % 5) * 0.9)).toFixed(1);
  const activePollingAgent = pipeline[heartbeatCount % pipeline.length];

  const handleReplay = () => {
    setReplayState({
      assessmentId: assessment.id,
      replaying: true,
      stepLimit: 1,
    });
    setSelectedAgentId(1);
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <section className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800/90 shadow-xs rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <span className="font-semibold text-orange-600 dark:text-orange-400">
              {assessment.dataOrigin}
            </span>
            <span>·</span>
            <span>{assessment.sector}</span>
          </div>
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white mt-1">
            Integrated 6-Agent Multi-Agent Assessment Architecture
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
            Agents share intermediate tensors, detections, coordinates, and facility
            graphs sequentially across a single unified workflow.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleReplay}
            disabled={replaying}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-orange-600 hover:bg-orange-500 disabled:opacity-60 text-xs sm:text-sm font-medium text-white transition-colors cursor-pointer"
          >
            {replaying ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Play className="w-4 h-4" />
            )}
            <span>{replaying ? 'Executing Pipeline...' : 'Replay 6-Agent Pipeline'}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('response')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 transition-colors cursor-pointer"
          >
            <span>View Decision Outputs</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* Live Simulated Orchestrator Stream Bar */}
      <section
        aria-label="Simulated Agent Telemetry Stream"
        className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800/90 rounded-xl px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-xs"
      >
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
            <span
              aria-hidden="true"
              className={`w-2 h-2 rounded-full ${
                streamActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-500'
              }`}
            />
            <span>{streamActive ? 'Agent Bus Streaming' : 'Agent Bus Paused'}</span>
          </span>
          <span className="font-mono font-semibold text-orange-600 dark:text-orange-400">
            DEMO DATA · SIMULATED STREAM
          </span>
          <span className="font-mono text-slate-700 dark:text-slate-300 tabular-nums flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-orange-500" aria-hidden="true" />
            Heartbeat #{heartbeatCount} · Agent {activePollingAgent.id} (
            {activePollingAgent.code}) · {simulatedLatencyMs}ms · {simulatedThroughput} MB/s
          </span>
        </div>

        <button
          type="button"
          onClick={() => setStreamActive((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 self-start lg:self-auto cursor-pointer"
        >
          {streamActive ? (
            <Pause className="w-3.5 h-3.5 text-orange-500" aria-hidden="true" />
          ) : (
            <Play className="w-3.5 h-3.5 text-emerald-500" aria-hidden="true" />
          )}
          <span>{streamActive ? 'Pause Telemetry' : 'Resume Telemetry'}</span>
        </button>
      </section>

      {/* 6-Agent Pipeline Grid */}
      <section
        aria-label="AI Agents Pipeline"
        className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
      >
        {pipeline.map((agent) => {
          const isSelected = selectedAgent.id === agent.id;
          const isPulsingNode = streamActive && activePollingAgent.id === agent.id;
          return (
            <button
              key={agent.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setSelectedAgentId(agent.id)}
              className={`text-left border rounded-xl p-4 shadow-xs flex flex-col justify-between gap-4 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer ${
                isSelected
                  ? 'border-orange-400 bg-orange-50/60 dark:bg-orange-500/10 dark:border-orange-500/60'
                  : 'bg-white dark:bg-[#0D1424] border-slate-200 dark:border-slate-800/90 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-8 h-8 rounded-lg bg-orange-50 dark:bg-orange-500/15 border border-orange-200 dark:border-orange-500/30 flex items-center justify-center shrink-0 ${
                        isPulsingNode ? 'ring-2 ring-orange-500/50' : ''
                      }`}
                    >
                      <Bot className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                    </div>
                    <div>
                      <p className="font-mono text-[11px] text-slate-600 dark:text-slate-400">
                        Agent {agent.id} · {agent.code}
                      </p>
                      <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                        {agent.name}
                      </h3>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap ${
                      agent.status === 'completed'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : agent.status === 'running'
                          ? 'text-orange-600 dark:text-orange-400'
                          : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {agent.status === 'completed' && (
                      <CheckCircle2 aria-hidden="true" className="w-3.5 h-3.5" />
                    )}
                    {agent.status === 'running' && (
                      <Loader2 aria-hidden="true" className="w-3.5 h-3.5 animate-spin" />
                    )}
                    <span>
                      {agent.status === 'completed'
                        ? 'Completed'
                        : agent.status === 'running'
                          ? 'Running'
                          : 'Queued'}
                    </span>
                  </span>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {agent.role}
                </p>

                <div className="bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-lg p-2.5 text-xs">
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    Current Task
                  </p>
                  <p className="text-slate-900 dark:text-slate-100 mt-0.5">
                    {agent.currentTask}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400">
                  <span>Progress</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                    {agent.progress}%
                  </span>
                </div>
                <div className="h-2 bg-slate-100 dark:bg-slate-900 rounded-full overflow-hidden border border-slate-200 dark:border-slate-800">
                  <div
                    className={`h-full transition-all duration-300 ${
                      agent.status === 'completed' ? 'bg-emerald-500' : 'bg-orange-500'
                    }`}
                    style={{ width: `${agent.progress}%` }}
                  />
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300 line-clamp-2 pt-1">
                  {agent.status === 'idle'
                    ? 'Waiting on upstream agent handoff...'
                    : agent.outputSummary}
                </p>
              </div>
            </button>
          );
        })}
      </section>

      {/* Shared Context & Inter-Agent Handoff Inspector */}
      <section className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800/90 shadow-xs rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Share2 className="w-4 h-4 text-orange-600 dark:text-orange-400" />
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Shared Context Payload — Agent {selectedAgent.id}: {selectedAgent.name}
          </h3>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="bg-slate-50 dark:bg-slate-900/75 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5 space-y-2">
            <p className="text-xs font-semibold text-slate-900 dark:text-white">
              Upstream Inputs Consumed
            </p>
            <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
              {selectedAgent.inputsReceived.map((inp) => (
                <li key={inp}>· {inp}</li>
              ))}
            </ul>
          </div>

          <div className="bg-slate-50 dark:bg-slate-900/75 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5 space-y-2">
            <p className="text-xs font-semibold text-slate-900 dark:text-white">
              Structured Output Summary
            </p>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              {selectedAgent.outputSummary}
            </p>
          </div>

          <div className="bg-slate-50 dark:bg-slate-900/75 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5">
            <p className="text-xs font-semibold text-slate-900 dark:text-white mb-2">
              Handoff State Object
            </p>
            <pre className="font-mono text-[11px] text-orange-700 dark:text-orange-400 overflow-x-auto">
              {JSON.stringify(selectedAgent.sharedPayload, null, 2)}
            </pre>
          </div>
        </div>
      </section>
    </div>
  );
};

