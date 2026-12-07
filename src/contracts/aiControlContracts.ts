import { WorkspaceId } from '../types/dgs';

export type AiControlMode =
  | 'observe'
  | 'assist'
  | 'execute'
  | 'automation'
  | 'testing'
  | 'visual-inspection'
  | 'development-audit';

export type ToolOrigin = 'native-command' | 'playwright-browser';

export type PermissionRiskLevel = 'read-only' | 'mutating' | 'destructive' | 'overwrite' | 'out-of-scope';

export interface RegisteredControlDescriptor {
  controlId: string;
  testId: string;
  accessibleName: string;
  workspace: WorkspaceId | 'global';
  controlType: 'button' | 'slider' | 'number' | 'text' | 'select' | 'checkbox' | 'canvas' | 'tab';
  description: string;
  supportedOperations: string[];
  validRange?: string;
  associatedEngine: string;
  associatedCommand?: string;
}

export interface NativeCommandSpec {
  id: string;
  name: string;
  description: string;
  category:
    | 'template'
    | 'navigation'
    | 'geometry'
    | 'artwork'
    | 'ai-design'
    | 'pattern'
    | 'sewing'
    | 'export'
    | 'project';
  riskLevel: PermissionRiskLevel;
  parametersSchema: Record<string, { type: string; required?: boolean; description: string }>;
}

export interface PlaywrightToolSpec {
  id: string;
  name: string;
  description: string;
  riskLevel: PermissionRiskLevel;
  parametersSchema: Record<string, { type: string; required?: boolean; description: string }>;
}

export interface PlannedStep {
  id: string;
  stepNumber: number;
  title: string;
  origin: ToolOrigin;
  toolOrCommandId: string;
  args: Record<string, unknown>;
  riskLevel: PermissionRiskLevel;
  status: 'pending' | 'awaiting-approval' | 'running' | 'completed' | 'failed' | 'skipped';
  verificationCheck: string;
  resultSummary?: string;
  error?: string;
  durationMs?: number;
}

export interface ExecutionLogEntry {
  id: string;
  timestamp: string;
  origin: ToolOrigin | 'system' | 'gemini';
  action: string;
  args?: Record<string, unknown>;
  status: 'ok' | 'blocked' | 'error' | 'info';
  message: string;
  durationMs?: number;
}

export interface VisualInspectionIssue {
  id: string;
  category:
    | 'overlapping-panels'
    | 'clipped-text'
    | 'invisible-controls'
    | 'poor-contrast'
    | 'incorrect-alignment'
    | 'broken-viewport'
    | 'missing-content'
    | 'unresponsive-controls'
    | 'unexpected-state';
  severity: 'low' | 'medium' | 'high';
  affectedControlId: string;
  description: string;
  recommendation: string;
}

export interface VisualInspectionReport {
  id: string;
  timestamp: string;
  source: 'playwright-screenshot' | 'canvas-snapshot';
  screenshotDataUrl?: string;
  summary: string;
  issues: VisualInspectionIssue[];
}

export interface WorkflowStep {
  id: string;
  order: number;
  label: string;
  origin: ToolOrigin;
  toolOrCommandId: string;
  args: Record<string, unknown>;
  checkpoint?: string;
}

export interface RecordedWorkflow {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  parameters: Record<string, string>;
  steps: WorkflowStep[];
}

export interface PlaywrightSessionStatus {
  playwrightAvailable: boolean;
  connected: boolean;
  sessionId: string | null;
  targetUrl: string | null;
  lastError: string | null;
  runtimeEnvironment: 'local-node' | 'container-headless-restricted';
}

export interface TestSuiteResult {
  id: string;
  workspace: string;
  suiteName: string;
  status: 'passed' | 'failed' | 'not-run' | 'unavailable';
  durationMs: number;
  assertionsPassed: number;
  assertionsTotal: number;
  consoleErrors: string[];
  screenshotUrl?: string;
  errorDetail?: string;
}
