import { ExecutionLogEntry, VisualInspectionReport } from '../../contracts/aiControlContracts';

export interface TelemetryStats {
  totalRuns: number;
  totalStepsExecuted: number;
  totalDurationMs: number;
  promptTokens: number;
  candidateTokens: number;
  totalTokens: number;
}

export const INITIAL_TELEMETRY_STATS: TelemetryStats = {
  totalRuns: 0,
  totalStepsExecuted: 0,
  totalDurationMs: 0,
  promptTokens: 0,
  candidateTokens: 0,
  totalTokens: 0
};

export function createLogEntry(
  origin: ExecutionLogEntry['origin'],
  action: string,
  status: ExecutionLogEntry['status'],
  message: string,
  args?: Record<string, unknown>,
  durationMs?: number
): ExecutionLogEntry {
  return {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toLocaleTimeString(),
    origin,
    action,
    args,
    status,
    message,
    durationMs
  };
}

export function createVisualReport(
  source: VisualInspectionReport['source'],
  summary: string,
  issues: VisualInspectionReport['issues'],
  screenshotDataUrl?: string
): VisualInspectionReport {
  return {
    id: `visrep-${Date.now()}`,
    timestamp: new Date().toLocaleTimeString(),
    source,
    summary,
    issues,
    screenshotDataUrl
  };
}
