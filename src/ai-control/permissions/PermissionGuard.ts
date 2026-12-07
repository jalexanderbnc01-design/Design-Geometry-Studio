import { AiControlMode, PermissionRiskLevel, PlannedStep } from '../../contracts/aiControlContracts';
import { getNativeCommandSpec } from '../../application-bridge/CommandBridge';
import { getPlaywrightToolSpec } from '../tools/PlaywrightToolRegistry';

export interface PermissionEvaluation {
  allowed: boolean;
  requiresConfirmation: boolean;
  reason?: string;
}

export function evaluateStepPermission(step: PlannedStep, mode: AiControlMode): PermissionEvaluation {
  const nativeSpec = step.origin === 'native-command' ? getNativeCommandSpec(step.toolOrCommandId) : undefined;
  const pwSpec = step.origin === 'playwright-browser' ? getPlaywrightToolSpec(step.toolOrCommandId) : undefined;

  if (!nativeSpec && !pwSpec) {
    return {
      allowed: false,
      requiresConfirmation: false,
      reason: `Rejected unregistered operation "${step.toolOrCommandId}".`
    };
  }

  const schema = nativeSpec?.parametersSchema || pwSpec?.parametersSchema || {};
  for (const [key, def] of Object.entries(schema)) {
    if (def.required && (step.args[key] === undefined || step.args[key] === null || step.args[key] === '')) {
      return {
        allowed: false,
        requiresConfirmation: false,
        reason: `Missing required parameter "${key}" for ${step.toolOrCommandId}.`
      };
    }
  }

  const risk: PermissionRiskLevel = nativeSpec?.riskLevel || pwSpec?.riskLevel || step.riskLevel;

  if (mode === 'observe') {
    if (risk !== 'read-only') {
      return {
        allowed: false,
        requiresConfirmation: false,
        reason: `Blocked in Observe mode: "${step.toolOrCommandId}" (${risk}) modifies state.`
      };
    }
    return { allowed: true, requiresConfirmation: false };
  }

  if (risk === 'destructive' || risk === 'overwrite' || risk === 'out-of-scope') {
    return {
      allowed: true,
      requiresConfirmation: true,
      reason: `Operation "${step.toolOrCommandId}" is classified as ${risk.toUpperCase()} and requires approval.`
    };
  }

  if (mode === 'assist' && risk === 'mutating') {
    return {
      allowed: true,
      requiresConfirmation: true,
      reason: `Assist mode requires approval before mutating workspace state (${step.toolOrCommandId}).`
    };
  }

  return { allowed: true, requiresConfirmation: false };
}
