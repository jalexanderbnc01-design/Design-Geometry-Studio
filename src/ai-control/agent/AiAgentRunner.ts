import {
  AiControlMode,
  ExecutionLogEntry,
  PlannedStep,
  VisualInspectionReport
} from '../../contracts/aiControlContracts';
import { AppBridgeContext, executeNativeCommand } from '../../application-bridge/CommandBridge';
import { evaluateStepPermission } from '../permissions/PermissionGuard';
import { generateExecutionPlan } from '../planner/ExecutionPlanner';
import {
  captureActiveViewportSnapshot,
  captureServerScreenshot,
  executeServerPlaywrightTool,
  requestGeminiVisualInspect
} from '../tools/PlaywrightToolRegistry';
import { auditDomAccessibility, listLiveControls } from '../registry/ControlRegistry';
import { createLogEntry, createVisualReport } from '../monitoring/TelemetryMonitor';

export interface AgentCallbacks {
  onStatusChange: (op: string) => void;
  onPlanUpdate: (steps: PlannedStep[]) => void;
  onLog: (entry: ExecutionLogEntry) => void;
  onTokens: (tokens: { promptTokens: number; candidateTokens: number; totalTokens: number }) => void;
  onStepExecuted: (durationMs: number, step: PlannedStep) => void;
  onVisualReport: (report: VisualInspectionReport) => void;
  onAwaitApproval: (step: PlannedStep, reason: string) => Promise<'approve' | 'skip' | 'reject'>;
  shouldPause: () => Promise<void>;
  isAborted: () => boolean;
}

export async function runVisualInspectionFlow(
  bridge: AppBridgeContext,
  playwrightConnected: boolean,
  cb: Pick<AgentCallbacks, 'onStatusChange' | 'onLog' | 'onTokens' | 'onVisualReport'>,
  signal?: AbortSignal
): Promise<VisualInspectionReport> {
  cb.onStatusChange('Capturing visual snapshot...');
  let dataUrl = '';
  let source: VisualInspectionReport['source'] = 'canvas-snapshot';

  if (playwrightConnected) {
    const shot = await captureServerScreenshot();
    if (shot.ok && shot.dataUrl) {
      dataUrl = shot.dataUrl;
      source = 'playwright-screenshot';
    }
  }

  if (!dataUrl) {
    dataUrl = await captureActiveViewportSnapshot();
    source = 'canvas-snapshot';
  }

  cb.onStatusChange('Running Gemini multimodal visual audit...');
  const controlsSummary = listLiveControls(bridge).map(c => ({
    controlId: c.controlId,
    workspace: c.workspace,
    enabled: c.enabled
  }));

  const st = bridge.getState();
  const res = await requestGeminiVisualInspect(
    {
      screenshotDataUrl: dataUrl,
      workspace: st.workspace,
      controlsSummary
    },
    signal
  );

  cb.onTokens(res.tokens);
  const report = createVisualReport(source, res.summary, res.issues, dataUrl);
  cb.onVisualReport(report);
  cb.onLog(
    createLogEntry(
      'gemini',
      'visual.inspect',
      'ok',
      `Visual inspection (${source}): ${res.issues.length} issue(s) reported.`
    )
  );
  return report;
}

export async function runDevelopmentAuditFlow(
  bridge: AppBridgeContext,
  playwrightConnected: boolean,
  cb: Pick<AgentCallbacks, 'onStatusChange' | 'onLog'>
): Promise<string> {
  cb.onStatusChange('Auditing DOM accessibility & state contracts...');
  const domAudit = auditDomAccessibility();
  const stateSnap = await executeNativeCommand('cmd.inspectState', {}, bridge);

  cb.onLog(
    createLogEntry(
      'system',
      'audit.dom',
      'ok',
      `Registry check: ${domAudit.mountedTestIds}/${domAudit.totalRegisteredControls} controls mounted in DOM; ${domAudit.missingInteractiveNames.length} unlabeled interactive elements.`
    )
  );

  if (playwrightConnected) {
    const consoleRes = await executeServerPlaywrightTool('pw.getConsoleErrors', {});
    cb.onLog(
      createLogEntry(
        'playwright-browser',
        'pw.getConsoleErrors',
        consoleRes.success ? 'ok' : 'error',
        consoleRes.message
      )
    );
  }

  const summary = `Audit complete: ${domAudit.mountedTestIds}/${domAudit.totalRegisteredControls} registered test IDs active. ${stateSnap.message}`;
  cb.onLog(createLogEntry('system', 'audit.summary', 'info', summary));
  return summary;
}

export async function executeAiLifecycle(
  instruction: string,
  mode: AiControlMode,
  bridge: AppBridgeContext,
  playwrightConnected: boolean,
  cb: AgentCallbacks,
  signal?: AbortSignal
): Promise<{ completed: number; failed: number; summary: string }> {
  // Step 1: Receive instruction
  cb.onLog(createLogEntry('system', 'lifecycle.start', 'info', `[${mode.toUpperCase()}] Instruction: "${instruction}"`));

  if (mode === 'visual-inspection') {
    const report = await runVisualInspectionFlow(bridge, playwrightConnected, cb, signal);
    cb.onStatusChange('Completed');
    return {
      completed: 1,
      failed: 0,
      summary: `${report.summary} (${report.issues.length} issues flagged)`
    };
  }

  if (mode === 'development-audit') {
    const auditMsg = await runDevelopmentAuditFlow(bridge, playwrightConnected, cb);
    cb.onStatusChange('Completed');
    return { completed: 1, failed: 0, summary: auditMsg };
  }

  // Step 2–4: Inspect state, discover tools, and generate plan via Gemini
  cb.onStatusChange('Inspecting state & planning via Gemini...');
  const planRes = await generateExecutionPlan(instruction, mode, bridge, signal);
  cb.onTokens(planRes.tokens);

  const steps = [...planRes.steps];
  cb.onPlanUpdate(steps);

  if (steps.length === 0) {
    const fallbackNote = planRes.assistantText || 'No tool calls planned for this instruction.';
    cb.onLog(createLogEntry('gemini', 'gemini.plan', 'info', fallbackNote));
    cb.onStatusChange('Idle');
    return { completed: 0, failed: 0, summary: fallbackNote };
  }

  let completed = 0;
  let failed = 0;

  // Step 5–9: Permission check, execution, re-inspection, verify, continue/pause/stop
  for (let i = 0; i < steps.length; i++) {
    if (cb.isAborted()) {
      cb.onLog(createLogEntry('system', 'lifecycle.abort', 'blocked', 'Execution stopped by user.'));
      break;
    }

    await cb.shouldPause();
    if (cb.isAborted()) break;

    const step = steps[i];
    const perm = evaluateStepPermission(step, mode);

    if (!perm.allowed) {
      step.status = 'failed';
      step.error = perm.reason || 'Permission denied';
      cb.onPlanUpdate([...steps]);
      cb.onLog(createLogEntry('system', step.toolOrCommandId, 'blocked', step.error, step.args));
      failed++;
      continue;
    }

    if (perm.requiresConfirmation) {
      step.status = 'awaiting-approval';
      cb.onPlanUpdate([...steps]);
      cb.onStatusChange(`Awaiting approval: ${step.title}`);
      const decision = await cb.onAwaitApproval(step, perm.reason || 'Confirmation required');
      if (decision === 'reject') {
        step.status = 'failed';
        step.error = 'Rejected by user';
        cb.onPlanUpdate([...steps]);
        cb.onLog(createLogEntry('system', step.toolOrCommandId, 'blocked', 'User rejected step execution'));
        break;
      } else if (decision === 'skip') {
        step.status = 'skipped';
        step.resultSummary = 'Skipped by user';
        cb.onPlanUpdate([...steps]);
        continue;
      }
    }

    step.status = 'running';
    cb.onPlanUpdate([...steps]);
    cb.onStatusChange(`Executing (${i + 1}/${steps.length}): ${step.title}`);
    const t0 = performance.now();

    try {
      const result =
        step.origin === 'native-command'
          ? await executeNativeCommand(step.toolOrCommandId, step.args, bridge)
          : await executeServerPlaywrightTool(step.toolOrCommandId, step.args, signal);

      const dur = Math.round(performance.now() - t0);
      step.durationMs = dur;

      if (result.success) {
        step.status = 'completed';
        step.resultSummary = result.message;
        completed++;
        cb.onLog(createLogEntry(step.origin, step.toolOrCommandId, 'ok', result.message, step.args, dur));
        cb.onStepExecuted(dur, step);
      } else {
        step.status = 'failed';
        step.error = result.message;
        failed++;
        cb.onLog(createLogEntry(step.origin, step.toolOrCommandId, 'error', result.message, step.args, dur));
      }
    } catch (err) {
      const dur = Math.round(performance.now() - t0);
      const msg = err instanceof Error ? err.message : String(err);
      step.status = 'failed';
      step.error = msg;
      failed++;
      cb.onLog(createLogEntry(step.origin, step.toolOrCommandId, 'error', msg, step.args, dur));
    }

    // Step 7–8: Re-inspect state after step
    await executeNativeCommand('cmd.inspectState', {}, bridge);
    cb.onPlanUpdate([...steps]);
  }

  // Step 10: Final Report
  const summary = `Completed ${completed}/${steps.length} step(s) (${failed} failed/blocked).`;
  cb.onStatusChange('Completed');
  cb.onLog(createLogEntry('system', 'lifecycle.complete', failed > 0 ? 'info' : 'ok', summary));
  return { completed, failed, summary };
}
