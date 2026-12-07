import React, { useState } from 'react';
import {
  Bot,
  Camera,
  Check,
  ChevronRight,
  Pause,
  Play,
  Plug,
  ShieldAlert,
  Square,
  X
} from 'lucide-react';
import { useAiControl } from '../AiControlContext';
import { AiControlMode } from '../../contracts/aiControlContracts';
import { VisualInspectionView } from './VisualInspectionView';
import { WorkflowRecorderView } from './WorkflowRecorderView';
import { ControlRegistryExplorer } from './ControlRegistryExplorer';
import { TestResultsPanel } from './TestResultsPanel';

const MODES: { id: AiControlMode; label: string }[] = [
  { id: 'observe', label: 'Observe (Read-Only)' },
  { id: 'assist', label: 'Assist (Approve Mutations)' },
  { id: 'execute', label: 'Execute' },
  { id: 'automation', label: 'Automation' },
  { id: 'testing', label: 'Testing' },
  { id: 'visual-inspection', label: 'Visual Inspection' },
  { id: 'development-audit', label: 'Development Audit' }
];

type PanelTab = 'agent' | 'visual' | 'workflows' | 'registry' | 'tests' | 'logs';

export function AiControlPanel() {
  const {
    isPanelOpen,
    setIsPanelOpen,
    panelWidth,
    setPanelWidth,
    mode,
    setMode,
    instruction,
    setInstruction,
    currentOperation,
    isRunning,
    isPaused,
    togglePause,
    stopExecution,
    executeInstruction,
    pendingApproval,
    resolveApproval,
    planSteps,
    logs,
    errorLogs,
    stats,
    sessionStatus,
    connectPlaywright,
    disconnectPlaywright,
    latestScreenshotUrl,
    captureScreenshotNow
  } = useAiControl();

  const [activeTab, setActiveTab] = useState<PanelTab>('agent');
  const [targetUrl, setTargetUrl] = useState('http://localhost:3000');

  if (!isPanelOpen) return null;

  const startResize = (e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const initW = panelWidth;
    const onMove = (ev: MouseEvent) => {
      const delta = startX - ev.clientX;
      setPanelWidth(Math.max(340, Math.min(680, initW + delta)));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  return (
    <aside
      data-testid="ai-control-panel"
      aria-label="AI UI Control Panel"
      style={{ width: panelWidth }}
      className="fixed top-[62px] right-0 bottom-[28px] z-40 bg-[#181b1e] border-l border-[#343940] shadow-2xl flex flex-col text-xs"
    >
      {/* Drag Resize Handle */}
      <div
        onMouseDown={startResize}
        title="Drag to resize AI Control Panel"
        className="absolute top-0 bottom-0 left-0 w-1.5 cursor-col-resize hover:bg-[#83ded0]/50 z-50"
      />

      {/* Panel Header */}
      <div className="px-3 py-2 bg-[#14171a] border-b border-[#343940] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Bot className="w-4 h-4 text-[#83ded0] shrink-0" />
          <div className="min-w-0">
            <div className="text-[11px] font-bold tracking-[0.8px] text-[#e7e9ed] truncate">
              AI UI CONTROL SYSTEM
            </div>
            <div className="text-[9px] font-mono text-[#a4adb8] truncate">
              OP: {currentOperation}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span
            data-testid="ai-connection-status"
            title={sessionStatus.availabilityReason || sessionStatus.lastError || 'Playwright session status'}
            className={`font-mono text-[9px] px-1.5 py-0.5 rounded border ${
              sessionStatus.connected
                ? 'border-[#3c625b] text-[#b3db83] bg-[#172b28]'
                : sessionStatus.playwrightAvailable
                ? 'border-[#47726c] text-[#83ded0] bg-[#20312f]'
                : 'border-[#62533d] text-[#e9ba80] bg-[#29251f]'
            }`}
          >
            {sessionStatus.connected
              ? 'PW: CONNECTED'
              : sessionStatus.playwrightAvailable
              ? 'PW: READY'
              : 'PW: LOCAL ONLY'}
          </span>
          <button
            data-testid="btn-hide-ai-control"
            aria-label="Hide AI Control Panel"
            onClick={() => setIsPanelOpen(false)}
            className="p-1 rounded border border-[#343940] text-[#a4adb8] hover:text-[#e7e9ed] hover:border-[#83ded0]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Mode Selector + Playwright Connection Row */}
      <div className="p-2.5 bg-[#1b1e23] border-b border-[#343940] space-y-2">
        <div className="grid grid-cols-[1fr_auto] gap-1.5 items-center">
          <select
            data-testid="ai-mode-selector"
            aria-label="AI Control Mode"
            value={mode}
            onChange={e => setMode(e.target.value as AiControlMode)}
            className="bg-[#121518] border border-[#343940] rounded px-2 py-1 text-[11px] text-[#e7e9ed] outline-none focus:border-[#83ded0]"
          >
            {MODES.map(m => (
              <option key={m.id} value={m.id}>
                Mode: {m.label}
              </option>
            ))}
          </select>
          <span
            className={`font-mono text-[9px] px-1.5 py-1 rounded border ${
              sessionStatus.geminiConfigured
                ? 'border-[#3c625b] text-[#b3db83] bg-[#172b28]'
                : 'border-[#62533d] text-[#e9ba80] bg-[#29251f]'
            }`}
          >
            {sessionStatus.geminiConfigured ? 'GEMINI READY' : 'NO API KEY'}
          </span>
        </div>

        {/* Instruction & Execution Buttons */}
        <textarea
          data-testid="ai-instruction-input"
          aria-label="AI Instruction Input"
          rows={2}
          value={instruction}
          onChange={e => setInstruction(e.target.value)}
          placeholder="e.g. Inspect current regions, verify R02 boundaries, or add architectural sample artwork and export PNG mask..."
          className="w-full bg-[#121518] border border-[#343940] rounded p-2 text-[11px] text-[#e7e9ed] outline-none focus:border-[#83ded0] resize-none"
        />

        <div className="flex items-center gap-1.5">
          <button
            data-testid="btn-ai-execute"
            aria-label="Execute AI Instruction"
            disabled={isRunning}
            onClick={() => executeInstruction()}
            className="flex-1 py-1.5 bg-[#83ded0] text-[#10211e] font-bold rounded text-[11px] flex items-center justify-center gap-1 disabled:opacity-40"
          >
            <Play className="w-3 h-3" /> Execute
          </button>
          <button
            data-testid="btn-ai-pause"
            aria-label="Pause or resume AI execution"
            disabled={!isRunning}
            onClick={togglePause}
            className="px-2.5 py-1.5 bg-[#242930] border border-[#343940] rounded hover:border-[#e9ba80] disabled:opacity-40 flex items-center gap-1"
          >
            <Pause className="w-3 h-3" /> {isPaused ? 'Resume' : 'Pause'}
          </button>
          <button
            data-testid="btn-ai-stop"
            aria-label="Stop AI execution"
            disabled={!isRunning}
            onClick={stopExecution}
            className="px-2.5 py-1.5 bg-[#242930] border border-[#343940] rounded hover:border-[#f2a3a3] text-[#f2a3a3] disabled:opacity-40 flex items-center gap-1"
          >
            <Square className="w-3 h-3" /> Stop
          </button>
          <button
            data-testid="btn-ai-screenshot"
            aria-label="Capture viewport screenshot"
            onClick={captureScreenshotNow}
            title="Capture Playwright or active canvas screenshot"
            className="p-1.5 bg-[#242930] border border-[#343940] rounded hover:border-[#83ded0] text-[#83ded0]"
          >
            <Camera className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Approval Prompt Banner */}
        {pendingApproval && (
          <div
            data-testid="ai-approval-banner"
            className="p-2 bg-[#29251f] border border-[#e9ba80] rounded space-y-1.5"
          >
            <div className="flex items-center gap-1.5 text-[#e9ba80] font-semibold text-[11px]">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              <span>Approval Required ({pendingApproval.step.toolOrCommandId})</span>
            </div>
            <div className="text-[10px] text-[#e7e9ed]">{pendingApproval.reason}</div>
            <div className="flex items-center gap-1.5">
              <button
                data-testid="btn-ai-approve"
                onClick={() => resolveApproval('approve')}
                className="flex-1 py-1 bg-[#83ded0] text-[#10211e] font-bold rounded text-[10px]"
              >
                Approve
              </button>
              <button
                data-testid="btn-ai-skip"
                onClick={() => resolveApproval('skip')}
                className="px-2.5 py-1 bg-[#242930] border border-[#343940] rounded text-[10px]"
              >
                Skip
              </button>
              <button
                data-testid="btn-ai-reject"
                onClick={() => resolveApproval('reject')}
                className="px-2.5 py-1 bg-[#2d1a1a] border border-[#7c3c3c] text-[#f2a3a3] rounded text-[10px]"
              >
                Stop
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex border-b border-[#343940] bg-[#14171a] overflow-x-auto text-[10px] font-mono">
        {(
          [
            ['agent', 'PLAN & LOGS'],
            ['visual', 'VISUAL'],
            ['workflows', 'WORKFLOWS'],
            ['registry', 'REGISTRY'],
            ['tests', 'TESTS'],
            ['logs', `ERRORS (${errorLogs.length})`]
          ] as [PanelTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            data-testid={`ai-tab-${id}`}
            onClick={() => setActiveTab(id)}
            className={`px-2.5 py-1.5 whitespace-nowrap border-b-2 transition-colors ${
              activeTab === id
                ? 'border-[#83ded0] text-[#83ded0] bg-[#1b1e23]'
                : 'border-transparent text-[#a4adb8] hover:text-[#e7e9ed]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Active Tab Content */}
      <div className="flex-1 overflow-y-auto">
        {activeTab === 'agent' && (
          <div className="p-2.5 space-y-3">
            {/* Local Playwright Session Control */}
            <div className="p-2 bg-[#14171b] border border-[#343940] rounded space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-mono text-[#a4adb8]">
                <span>PLAYWRIGHT BROWSER SESSION</span>
                <span>{sessionStatus.runtimeEnvironment}</span>
              </div>
              <div className="flex gap-1.5">
                <input
                  value={targetUrl}
                  onChange={e => setTargetUrl(e.target.value)}
                  aria-label="Playwright session target URL"
                  className="flex-1 bg-[#121518] border border-[#343940] rounded px-2 py-1 text-[10px] font-mono text-[#e7e9ed]"
                />
                {!sessionStatus.connected ? (
                  <button
                    onClick={() => connectPlaywright(targetUrl)}
                    className="px-2 py-1 bg-[#242930] border border-[#343940] rounded hover:border-[#83ded0] text-[10px] flex items-center gap-1"
                  >
                    <Plug className="w-3 h-3" /> Connect
                  </button>
                ) : (
                  <button
                    onClick={disconnectPlaywright}
                    className="px-2 py-1 bg-[#2d1a1a] border border-[#7c3c3c] text-[#f2a3a3] rounded text-[10px]"
                  >
                    Disconnect
                  </button>
                )}
              </div>
              {sessionStatus.availabilityReason && !sessionStatus.playwrightAvailable && (
                <div className="text-[10px] text-[#e9ba80]">{sessionStatus.availabilityReason}</div>
              )}
            </div>

            {/* Execution Plan */}
            <div>
              <div className="text-[10px] font-mono text-[#a4adb8] mb-1">
                EXECUTION PLAN ({planSteps.length} STEPS)
              </div>
              {planSteps.length === 0 ? (
                <div className="p-2.5 border border-dashed border-[#343940] rounded text-[#a4adb8] text-[10px] text-center">
                  Submit an instruction or replay a workflow to inspect planned steps.
                </div>
              ) : (
                <div className="space-y-1">
                  {planSteps.map(st => (
                    <div
                      key={st.id}
                      className="p-2 bg-[#14171b] border border-[#343940] rounded space-y-0.5 text-[10px]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-[#e7e9ed] flex items-center gap-1">
                          {st.status === 'completed' ? (
                            <Check className="w-3 h-3 text-[#b3db83]" />
                          ) : (
                            <ChevronRight className="w-3 h-3 text-[#83ded0]" />
                          )}
                          {st.stepNumber}. {st.title}
                        </span>
                        <span
                          className={`font-mono text-[9px] uppercase ${
                            st.status === 'completed'
                              ? 'text-[#b3db83]'
                              : st.status === 'failed'
                              ? 'text-[#f2a3a3]'
                              : st.status === 'awaiting-approval'
                              ? 'text-[#e9ba80]'
                              : 'text-[#83ded0]'
                          }`}
                        >
                          {st.status}
                        </span>
                      </div>
                      <div className="font-mono text-[9px] text-[#a4adb8]">
                        [{st.origin}] {st.toolOrCommandId} {JSON.stringify(st.args)}
                      </div>
                      {st.resultSummary && <div className="text-[#b3db83]">{st.resultSummary}</div>}
                      {st.error && <div className="text-[#f2a3a3]">{st.error}</div>}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Latest Screenshot Thumbnail */}
            {latestScreenshotUrl && (
              <div>
                <div className="text-[10px] font-mono text-[#a4adb8] mb-1">LATEST SCREENSHOT</div>
                <img
                  src={latestScreenshotUrl}
                  alt="Latest viewport snapshot"
                  className="w-full max-h-36 object-contain rounded border border-[#343940] bg-[#0e1114]"
                />
              </div>
            )}

            {/* Tool Execution History */}
            <div>
              <div className="text-[10px] font-mono text-[#a4adb8] mb-1">
                TOOL EXECUTION HISTORY ({logs.length})
              </div>
              <div className="space-y-1 max-h-48 overflow-y-auto">
                {[...logs].reverse().map(l => (
                  <div key={l.id} className="p-1.5 bg-[#121518] border border-[#2a2f36] rounded text-[10px]">
                    <div className="flex items-center justify-between font-mono text-[9px]">
                      <span className="text-[#83ded0]">{l.action}</span>
                      <span
                        className={
                          l.status === 'ok'
                            ? 'text-[#b3db83]'
                            : l.status === 'error' || l.status === 'blocked'
                            ? 'text-[#f2a3a3]'
                            : 'text-[#a4adb8]'
                        }
                      >
                        {l.timestamp} {l.durationMs !== undefined ? `(${l.durationMs}ms)` : ''}
                      </span>
                    </div>
                    <div className="text-[#e7e9ed]">{l.message}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'visual' && <VisualInspectionView />}
        {activeTab === 'workflows' && <WorkflowRecorderView />}
        {activeTab === 'registry' && <ControlRegistryExplorer />}
        {activeTab === 'tests' && <TestResultsPanel />}
        {activeTab === 'logs' && (
          <div className="p-2.5 space-y-1.5">
            {errorLogs.length === 0 ? (
              <div className="p-4 border border-dashed border-[#343940] rounded text-center text-[#a4adb8] text-[10px]">
                No error or blocked operation logs recorded.
              </div>
            ) : (
              [...errorLogs].reverse().map(e => (
                <div key={e.id} className="p-2 bg-[#2d1a1a] border border-[#7c3c3c] rounded text-[10px]">
                  <div className="font-mono text-[9px] text-[#f2a3a3]">
                    {e.timestamp} · {e.action} · {e.status.toUpperCase()}
                  </div>
                  <div className="text-[#e7e9ed]">{e.message}</div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Telemetry & Token Footer */}
      <div className="px-3 py-1.5 bg-[#14171a] border-t border-[#343940] flex items-center justify-between font-mono text-[9px] text-[#a4adb8]">
        <span>RUNS: {stats.totalRuns} · STEPS: {stats.totalStepsExecuted}</span>
        <span>TIME: {stats.totalDurationMs}ms</span>
        <span>TOKENS: {stats.totalTokens}</span>
      </div>
    </aside>
  );
}
