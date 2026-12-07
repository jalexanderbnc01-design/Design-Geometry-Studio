import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AiControlMode,
  ExecutionLogEntry,
  PlannedStep,
  PlaywrightSessionStatus,
  RecordedWorkflow,
  TestSuiteResult,
  VisualInspectionReport,
  WorkflowStep
} from '../contracts/aiControlContracts';
import { AppBridgeContext, executeNativeCommand } from '../application-bridge/CommandBridge';
import { useProject } from '../store/ProjectContext';
import {
  captureActiveViewportSnapshot,
  captureServerScreenshot,
  cancelServerOperations,
  executeServerPlaywrightTool,
  fetchSessionStatus,
  runPlaywrightTests,
  startPlaywrightSession,
  stopPlaywrightSession
} from './tools/PlaywrightToolRegistry';
import { executeAiLifecycle, runVisualInspectionFlow } from './agent/AiAgentRunner';
import { INITIAL_TELEMETRY_STATS, TelemetryStats, createLogEntry } from './monitoring/TelemetryMonitor';
import { PRESET_WORKFLOWS, substituteWorkflowArgs } from './workflows/WorkflowRecorder';
import { evaluateStepPermission } from './permissions/PermissionGuard';

interface PendingApproval {
  step: PlannedStep;
  reason: string;
  resolve: (decision: 'approve' | 'skip' | 'reject') => void;
}

interface AiControlContextType {
  isPanelOpen: boolean;
  setIsPanelOpen: (v: boolean) => void;
  panelWidth: number;
  setPanelWidth: (w: number) => void;
  mode: AiControlMode;
  setMode: (m: AiControlMode) => void;
  instruction: string;
  setInstruction: (s: string) => void;
  currentOperation: string;
  isRunning: boolean;
  isPaused: boolean;
  togglePause: () => void;
  stopExecution: () => void;
  executeInstruction: (overridePrompt?: string) => Promise<void>;
  pendingApproval: PendingApproval | null;
  resolveApproval: (decision: 'approve' | 'skip' | 'reject') => void;
  planSteps: PlannedStep[];
  logs: ExecutionLogEntry[];
  errorLogs: ExecutionLogEntry[];
  stats: TelemetryStats;
  sessionStatus: PlaywrightSessionStatus & { geminiConfigured: boolean; availabilityReason?: string | null };
  refreshSessionStatus: () => Promise<void>;
  connectPlaywright: (url: string) => Promise<void>;
  disconnectPlaywright: () => Promise<void>;
  latestScreenshotUrl: string | null;
  captureScreenshotNow: () => Promise<void>;
  visualReport: VisualInspectionReport | null;
  triggerVisualInspection: () => Promise<void>;
  workflows: RecordedWorkflow[];
  isRecordingWorkflow: boolean;
  recordingSteps: WorkflowStep[];
  startWorkflowRecording: () => void;
  stopWorkflowRecording: () => RecordedWorkflow | null;
  playWorkflow: (workflowId: string, params: Record<string, string>) => Promise<void>;
  updateWorkflowStepArgs: (workflowId: string, stepId: string, args: Record<string, unknown>) => void;
  addImportedWorkflow: (wf: RecordedWorkflow) => void;
  testResults: TestSuiteResult[];
  isRunningTests: boolean;
  triggerTestSuite: (suite?: string) => Promise<void>;
  bridge: AppBridgeContext;
}

const AiControlContext = createContext<AiControlContextType | null>(null);

export function AiControlProvider({ children }: { children: React.ReactNode }) {
  const proj = useProject();
  const projRef = useRef(proj);
  projRef.current = proj;

  const bridge = useMemo<AppBridgeContext>(
    () => ({
      getState: () => {
        const p = projRef.current;
        return {
          projectName: p.projectName,
          surface: p.surface,
          workspace: p.workspace,
          width: p.width,
          height: p.height,
          physicalW: p.physicalW,
          physicalH: p.physicalH,
          source: p.source,
          regions: p.regions,
          selectedRegionId: p.selectedRegionId,
          boundaryType: p.boundaryType,
          seams: p.seams,
          artworkLayers: p.artworkLayers,
          selectedArtworkId: p.selectedArtworkId,
          viewportLayout: p.viewportLayout,
          viewportModes: p.viewportModes,
          aiSettings: p.aiSettings as unknown as Record<string, unknown>,
          patternSettings: p.patternSettings as unknown as Record<string, unknown>,
          simulationSettings: p.simulationSettings as unknown as Record<string, unknown>,
          productionSettings: p.productionSettings as unknown as Record<string, unknown>,
          historyCount: p.history.length,
          futureCount: p.future.length
        };
      },
      actions: {
        setWorkspace: w => projRef.current.setWorkspace(w),
        setSurface: s => projRef.current.setSurface(s),
        setViewportLayout: l => projRef.current.setViewportLayout(l),
        setViewportMode: (idx, m) => projRef.current.setViewportMode(idx, m),
        setSelectedRegionId: id => projRef.current.setSelectedRegionId(id),
        updateRegion: (id, f, lbl) => projRef.current.updateRegion(id, f, lbl),
        verifyRegion: id => projRef.current.verifyRegion(id),
        addRegion: r => projRef.current.addRegion(r),
        deleteRegion: id => projRef.current.deleteRegion(id),
        runTemplateProcessing: a => projRef.current.runTemplateProcessing(a),
        extractSvgRegions: () => projRef.current.extractSvgRegions(),
        addArtworkLayer: l => projRef.current.addArtworkLayer(l),
        updateArtworkLayer: (id, f) => projRef.current.updateArtworkLayer(id, f),
        setAiSettings: f => projRef.current.setAiSettings(f as never),
        saveToLocalLibrary: () => projRef.current.saveToLocalLibrary(),
        exportProjectJson: () => projRef.current.exportProjectJson(),
        undo: () => projRef.current.undo(),
        redo: () => projRef.current.redo(),
        notify: msg => projRef.current.notify(msg)
      }
    }),
    []
  );

  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [panelWidth, setPanelWidth] = useState(410);
  const [mode, setMode] = useState<AiControlMode>('execute');
  const [instruction, setInstruction] = useState('');
  const [currentOperation, setCurrentOperation] = useState('Idle');
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [pendingApproval, setPendingApproval] = useState<PendingApproval | null>(null);
  const [planSteps, setPlanSteps] = useState<PlannedStep[]>([]);
  const [logs, setLogs] = useState<ExecutionLogEntry[]>([]);
  const [stats, setStats] = useState<TelemetryStats>(INITIAL_TELEMETRY_STATS);
  const [latestScreenshotUrl, setLatestScreenshotUrl] = useState<string | null>(null);
  const [visualReport, setVisualReport] = useState<VisualInspectionReport | null>(null);
  const [workflows, setWorkflows] = useState<RecordedWorkflow[]>(PRESET_WORKFLOWS);
  const [isRecordingWorkflow, setIsRecordingWorkflow] = useState(false);
  const [recordingSteps, setRecordingSteps] = useState<WorkflowStep[]>([]);
  const [testResults, setTestResults] = useState<TestSuiteResult[]>([]);
  const [isRunningTests, setIsRunningTests] = useState(false);

  const [sessionStatus, setSessionStatus] = useState<
    PlaywrightSessionStatus & { geminiConfigured: boolean; availabilityReason?: string | null }
  >({
    playwrightAvailable: false,
    connected: false,
    sessionId: null,
    targetUrl: null,
    lastError: null,
    runtimeEnvironment: 'container-headless-restricted',
    geminiConfigured: false,
    availabilityReason: 'Checking backend AI Control status...'
  });

  const abortControllerRef = useRef<AbortController | null>(null);
  const abortedRef = useRef(false);
  const pausedRef = useRef(false);
  const pauseResolversRef = useRef<Array<() => void>>([]);
  const recordingRef = useRef(false);
  recordingRef.current = isRecordingWorkflow;

  const appendLog = useCallback((entry: ExecutionLogEntry) => {
    setLogs(prev => [...prev.slice(-149), entry]);
  }, []);

  const errorLogs = useMemo(() => logs.filter(l => l.status === 'error' || l.status === 'blocked'), [logs]);

  const refreshSessionStatus = useCallback(async () => {
    try {
      const s = await fetchSessionStatus();
      setSessionStatus(s);
    } catch (err) {
      setSessionStatus(prev => ({
        ...prev,
        connected: false,
        lastError: err instanceof Error ? err.message : 'Status check failed'
      }));
    }
  }, []);

  useEffect(() => {
    refreshSessionStatus();
  }, [refreshSessionStatus]);

  const connectPlaywright = async (url: string) => {
    setCurrentOperation('Connecting Playwright Chromium session...');
    try {
      const res = await startPlaywrightSession(url, true);
      if (res.ok) {
        appendLog(createLogEntry('playwright-browser', 'session.start', 'ok', `Connected Chromium to ${url}`));
      } else {
        appendLog(createLogEntry('playwright-browser', 'session.start', 'error', res.error || 'Connection failed'));
      }
    } catch (err) {
      appendLog(
        createLogEntry(
          'playwright-browser',
          'session.start',
          'error',
          err instanceof Error ? err.message : 'Connection failed'
        )
      );
    } finally {
      setCurrentOperation('Idle');
      await refreshSessionStatus();
    }
  };

  const disconnectPlaywright = async () => {
    await stopPlaywrightSession();
    appendLog(createLogEntry('playwright-browser', 'session.stop', 'info', 'Closed Playwright session'));
    await refreshSessionStatus();
  };

  const togglePause = () => {
    if (!pausedRef.current) {
      pausedRef.current = true;
      setIsPaused(true);
      setCurrentOperation('Paused');
    } else {
      pausedRef.current = false;
      setIsPaused(false);
      pauseResolversRef.current.forEach(r => r());
      pauseResolversRef.current = [];
    }
  };

  const stopExecution = () => {
    abortedRef.current = true;
    abortControllerRef.current?.abort();
    pausedRef.current = false;
    setIsPaused(false);
    pauseResolversRef.current.forEach(r => r());
    pauseResolversRef.current = [];
    if (pendingApproval) {
      pendingApproval.resolve('reject');
      setPendingApproval(null);
    }
    cancelServerOperations().catch(() => {});
    setIsRunning(false);
    setCurrentOperation('Stopped');
  };

  const resolveApproval = (decision: 'approve' | 'skip' | 'reject') => {
    if (!pendingApproval) return;
    pendingApproval.resolve(decision);
    setPendingApproval(null);
  };

  const makeShouldPause = () => async () => {
    if (!pausedRef.current) return;
    await new Promise<void>(resolve => {
      pauseResolversRef.current.push(resolve);
    });
  };

  const executeInstruction = async (overridePrompt?: string) => {
    const promptText = (overridePrompt ?? instruction).trim();
    if (!promptText && mode !== 'visual-inspection' && mode !== 'development-audit') {
      projRef.current.notify('Enter an AI instruction first');
      return;
    }

    abortedRef.current = false;
    pausedRef.current = false;
    setIsPaused(false);
    setIsRunning(true);
    setPlanSteps([]);
    const ac = new AbortController();
    abortControllerRef.current = ac;

    try {
      setStats(prev => ({ ...prev, totalRuns: prev.totalRuns + 1 }));
      await executeAiLifecycle(
        promptText || `Run ${mode}`,
        mode,
        bridge,
        sessionStatus.connected,
        {
          onStatusChange: setCurrentOperation,
          onPlanUpdate: setPlanSteps,
          onLog: appendLog,
          onTokens: t =>
            setStats(prev => ({
              ...prev,
              promptTokens: prev.promptTokens + (t.promptTokens || 0),
              candidateTokens: prev.candidateTokens + (t.candidateTokens || 0),
              totalTokens: prev.totalTokens + (t.totalTokens || 0)
            })),
          onStepExecuted: (dur, step) => {
            setStats(prev => ({
              ...prev,
              totalStepsExecuted: prev.totalStepsExecuted + 1,
              totalDurationMs: prev.totalDurationMs + dur
            }));
            if (recordingRef.current) {
              setRecordingSteps(prev => [
                ...prev,
                {
                  id: `rec-${Date.now()}-${prev.length + 1}`,
                  order: prev.length + 1,
                  label: step.title,
                  origin: step.origin,
                  toolOrCommandId: step.toolOrCommandId,
                  args: step.args
                }
              ]);
            }
          },
          onVisualReport: rep => {
            setVisualReport(rep);
            if (rep.screenshotDataUrl) setLatestScreenshotUrl(rep.screenshotDataUrl);
          },
          onAwaitApproval: (step, reason) =>
            new Promise<'approve' | 'skip' | 'reject'>(resolve => {
              setPendingApproval({ step, reason, resolve });
            }),
          shouldPause: makeShouldPause(),
          isAborted: () => abortedRef.current
        },
        ac.signal
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      appendLog(createLogEntry('system', 'agent.error', 'error', msg));
      setCurrentOperation('Error');
    } finally {
      setIsRunning(false);
    }
  };

  const captureScreenshotNow = async () => {
    if (sessionStatus.connected) {
      const res = await captureServerScreenshot();
      if (res.ok && res.dataUrl) {
        setLatestScreenshotUrl(res.dataUrl);
        appendLog(createLogEntry('playwright-browser', 'pw.screenshot', 'ok', 'Captured Playwright viewport PNG'));
        return;
      }
    }
    const snap = await captureActiveViewportSnapshot();
    if (snap) {
      setLatestScreenshotUrl(snap);
      appendLog(createLogEntry('system', 'canvas.snapshot', 'ok', 'Captured active CAD viewport PNG snapshot'));
    }
  };

  const triggerVisualInspection = async () => {
    setIsRunning(true);
    try {
      await runVisualInspectionFlow(bridge, sessionStatus.connected, {
        onStatusChange: setCurrentOperation,
        onLog: appendLog,
        onTokens: t =>
          setStats(prev => ({
            ...prev,
            promptTokens: prev.promptTokens + (t.promptTokens || 0),
            candidateTokens: prev.candidateTokens + (t.candidateTokens || 0),
            totalTokens: prev.totalTokens + (t.totalTokens || 0)
          })),
        onVisualReport: rep => {
          setVisualReport(rep);
          if (rep.screenshotDataUrl) setLatestScreenshotUrl(rep.screenshotDataUrl);
        }
      });
    } catch (err) {
      appendLog(createLogEntry('gemini', 'visual.inspect', 'error', err instanceof Error ? err.message : String(err)));
    } finally {
      setCurrentOperation('Idle');
      setIsRunning(false);
    }
  };

  const startWorkflowRecording = () => {
    setRecordingSteps([]);
    setIsRecordingWorkflow(true);
    appendLog(createLogEntry('system', 'workflow.record', 'info', 'Started workflow recording'));
  };

  const stopWorkflowRecording = () => {
    setIsRecordingWorkflow(false);
    if (recordingSteps.length === 0) return null;
    const wf: RecordedWorkflow = {
      id: `wf-rec-${Date.now()}`,
      name: `Recorded Workflow (${new Date().toLocaleTimeString()})`,
      description: 'Captured sequence of AI Control & CAD steps.',
      createdAt: new Date().toISOString(),
      parameters: {},
      steps: recordingSteps
    };
    setWorkflows(prev => [wf, ...prev]);
    appendLog(createLogEntry('system', 'workflow.save', 'ok', `Saved workflow "${wf.name}" (${wf.steps.length} steps)`));
    return wf;
  };

  const playWorkflow = async (workflowId: string, params: Record<string, string>) => {
    const wf = workflows.find(w => w.id === workflowId);
    if (!wf) return;

    abortedRef.current = false;
    pausedRef.current = false;
    setIsPaused(false);
    setIsRunning(true);
    setCurrentOperation(`Replaying workflow: ${wf.name}`);
    appendLog(createLogEntry('system', 'workflow.play', 'info', `Starting workflow "${wf.name}"`));

    const planned: PlannedStep[] = wf.steps.map((s, idx) => ({
      id: s.id,
      stepNumber: idx + 1,
      title: s.label,
      origin: s.origin,
      toolOrCommandId: s.toolOrCommandId,
      args: substituteWorkflowArgs(s.args, params),
      riskLevel: 'mutating',
      status: 'pending',
      verificationCheck: s.checkpoint || `Verify ${s.toolOrCommandId}`
    }));
    setPlanSteps(planned);

    for (let i = 0; i < planned.length; i++) {
      if (abortedRef.current) break;
      await makeShouldPause()();
      if (abortedRef.current) break;

      const step = planned[i];
      const perm = evaluateStepPermission(step, mode);
      if (!perm.allowed) {
        step.status = 'failed';
        step.error = perm.reason;
        setPlanSteps([...planned]);
        appendLog(createLogEntry('system', step.toolOrCommandId, 'blocked', perm.reason || 'Blocked'));
        break;
      }

      if (perm.requiresConfirmation) {
        step.status = 'awaiting-approval';
        setPlanSteps([...planned]);
        const decision = await new Promise<'approve' | 'skip' | 'reject'>(resolve => {
          setPendingApproval({ step, reason: perm.reason || 'Workflow step confirmation', resolve });
        });
        if (decision === 'reject') break;
        if (decision === 'skip') {
          step.status = 'skipped';
          setPlanSteps([...planned]);
          continue;
        }
      }

      step.status = 'running';
      setPlanSteps([...planned]);
      const t0 = performance.now();
      const res =
        step.origin === 'native-command'
          ? await executeNativeCommand(step.toolOrCommandId, step.args, bridge)
          : await executeServerPlaywrightTool(step.toolOrCommandId, step.args);
      step.durationMs = Math.round(performance.now() - t0);
      step.status = res.success ? 'completed' : 'failed';
      step.resultSummary = res.success ? res.message : undefined;
      step.error = res.success ? undefined : res.message;
      setPlanSteps([...planned]);
      appendLog(createLogEntry(step.origin, step.toolOrCommandId, res.success ? 'ok' : 'error', res.message, step.args, step.durationMs));
    }

    setIsRunning(false);
    setCurrentOperation('Idle');
  };

  const updateWorkflowStepArgs = (workflowId: string, stepId: string, args: Record<string, unknown>) => {
    setWorkflows(prev =>
      prev.map(w =>
        w.id === workflowId
          ? { ...w, steps: w.steps.map(s => (s.id === stepId ? { ...s, args } : s)) }
          : w
      )
    );
  };

  const addImportedWorkflow = (wf: RecordedWorkflow) => {
    setWorkflows(prev => [wf, ...prev]);
    appendLog(createLogEntry('system', 'workflow.import', 'ok', `Imported workflow "${wf.name}"`));
  };

  const triggerTestSuite = async (suite?: string) => {
    setIsRunningTests(true);
    try {
      const res = await runPlaywrightTests(suite);
      setTestResults(res.results);
      appendLog(
        createLogEntry(
          'playwright-browser',
          'tests.run',
          res.available ? 'ok' : 'info',
          res.available ? `Executed ${res.results.length} Playwright suite(s)` : 'Playwright test runner unavailable in container'
        )
      );
    } catch (err) {
      appendLog(createLogEntry('playwright-browser', 'tests.run', 'error', err instanceof Error ? err.message : String(err)));
    } finally {
      setIsRunningTests(false);
    }
  };

  return (
    <AiControlContext.Provider
      value={{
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
        refreshSessionStatus,
        connectPlaywright,
        disconnectPlaywright,
        latestScreenshotUrl,
        captureScreenshotNow,
        visualReport,
        triggerVisualInspection,
        workflows,
        isRecordingWorkflow,
        recordingSteps,
        startWorkflowRecording,
        stopWorkflowRecording,
        playWorkflow,
        updateWorkflowStepArgs,
        addImportedWorkflow,
        testResults,
        isRunningTests,
        triggerTestSuite,
        bridge
      }}
    >
      {children}
    </AiControlContext.Provider>
  );
}

export function useAiControl() {
  const ctx = useContext(AiControlContext);
  if (!ctx) throw new Error('useAiControl must be used within AiControlProvider');
  return ctx;
}
