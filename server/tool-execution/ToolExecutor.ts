import type { PlaywrightToolSpec } from '../../src/contracts/aiControlContracts.ts';
import { playwrightService } from '../playwright/PlaywrightService.ts';
import { sessionManager } from '../sessions/SessionManager.ts';

export const SERVER_PLAYWRIGHT_TOOL_SPECS: PlaywrightToolSpec[] = [
  {
    id: 'pw.inspectElements',
    name: 'Inspect Interface Elements',
    description: 'Inspect visible DOM controls and data-testid attributes in the active browser session.',
    riskLevel: 'read-only',
    parametersSchema: {
      testId: { type: 'string', description: 'Optional specific data-testid to inspect' }
    }
  },
  {
    id: 'pw.accessibilitySnapshot',
    name: 'Read Accessibility Snapshot',
    description: 'Read structured accessibility tree from Playwright.',
    riskLevel: 'read-only',
    parametersSchema: {}
  },
  {
    id: 'pw.screenshot',
    name: 'Capture Browser Screenshot',
    description: 'Capture live PNG screenshot of the browser viewport.',
    riskLevel: 'read-only',
    parametersSchema: {}
  },
  {
    id: 'pw.click',
    name: 'Click Control',
    description: 'Click an interface button or tab using semantic locator (testId, label, or role+name).',
    riskLevel: 'mutating',
    parametersSchema: {
      testId: { type: 'string', description: 'Stable data-testid attribute' },
      label: { type: 'string', description: 'Accessible aria-label' },
      role: { type: 'string', description: 'ARIA role' },
      name: { type: 'string', description: 'Accessible name for role' }
    }
  },
  {
    id: 'pw.fill',
    name: 'Fill Input',
    description: 'Enter text or numeric string into a labeled or testId input field.',
    riskLevel: 'mutating',
    parametersSchema: {
      testId: { type: 'string', description: 'Stable data-testid attribute' },
      label: { type: 'string', description: 'Accessible label' },
      value: { type: 'string', required: true, description: 'Value to fill' }
    }
  },
  {
    id: 'pw.selectOption',
    name: 'Select Dropdown Option',
    description: 'Select an option on a <select> control using semantic locator.',
    riskLevel: 'mutating',
    parametersSchema: {
      testId: { type: 'string', description: 'Stable data-testid attribute' },
      label: { type: 'string', description: 'Accessible label' },
      value: { type: 'string', required: true, description: 'Option value' }
    }
  },
  {
    id: 'pw.movePointer',
    name: 'Move Pointer',
    description: 'Move mouse pointer to viewport coordinates (fallback when semantic click cannot target canvas coords).',
    riskLevel: 'mutating',
    parametersSchema: {
      x: { type: 'number', required: true, description: 'X coordinate in pixels' },
      y: { type: 'number', required: true, description: 'Y coordinate in pixels' }
    }
  },
  {
    id: 'pw.drag',
    name: 'Drag Object',
    description: 'Perform pointer drag between two viewport coordinates.',
    riskLevel: 'mutating',
    parametersSchema: {
      fromX: { type: 'number', required: true, description: 'Start X px' },
      fromY: { type: 'number', required: true, description: 'Start Y px' },
      toX: { type: 'number', required: true, description: 'End X px' },
      toY: { type: 'number', required: true, description: 'End Y px' }
    }
  },
  {
    id: 'pw.uploadFile',
    name: 'Upload Authorized File',
    description: 'Upload a file strictly from public/ or test-assets/ into an authorized file input.',
    riskLevel: 'out-of-scope',
    parametersSchema: {
      testId: { type: 'string', required: true, description: 'Target input data-testid' },
      filePath: { type: 'string', required: true, description: 'Path under public/ or test-assets/' }
    }
  },
  {
    id: 'pw.switchWorkspace',
    name: 'Switch Workspace (Browser)',
    description: 'Click a workspace navigation tab via its stable testId.',
    riskLevel: 'mutating',
    parametersSchema: {
      workspace: { type: 'string', required: true, description: 'Workspace ID (import..production)' }
    }
  },
  {
    id: 'pw.readValue',
    name: 'Read Control Value',
    description: 'Read current value or displayed text of a UI control.',
    riskLevel: 'read-only',
    parametersSchema: {
      testId: { type: 'string', required: true, description: 'Target control data-testid' }
    }
  },
  {
    id: 'pw.getConsoleErrors',
    name: 'Inspect Console Errors',
    description: 'Retrieve captured browser console and uncaught page errors.',
    riskLevel: 'read-only',
    parametersSchema: {}
  },
  {
    id: 'pw.verifyResult',
    name: 'Verify UI Result',
    description: 'Assert that a target control reflects an expected value or substring.',
    riskLevel: 'read-only',
    parametersSchema: {
      testId: { type: 'string', required: true, description: 'Target control data-testid' },
      expectedText: { type: 'string', required: true, description: 'Expected text/value substring' }
    }
  }
];

export async function executePlaywrightTool(
  toolId: string,
  args: Record<string, unknown>
): Promise<{ success: boolean; data?: unknown; message: string }> {
  const started = Date.now();
  const spec = SERVER_PLAYWRIGHT_TOOL_SPECS.find(t => t.id === toolId);
  if (!spec) {
    return { success: false, message: `Unregistered Playwright tool: ${toolId}` };
  }

  let outcome: { success: boolean; data?: unknown; message: string };

  switch (toolId) {
    case 'pw.inspectElements': {
      const r = await playwrightService.inspectElements(args.testId ? String(args.testId) : undefined);
      outcome = { success: r.ok, data: r.data, message: r.error || 'Inspected UI elements' };
      break;
    }
    case 'pw.accessibilitySnapshot': {
      const r = await playwrightService.accessibilitySnapshot();
      outcome = { success: r.ok, data: r.data, message: r.error || 'Captured accessibility snapshot' };
      break;
    }
    case 'pw.screenshot': {
      const r = await playwrightService.captureScreenshot();
      outcome = { success: r.ok, data: r.dataUrl ? { dataUrl: r.dataUrl } : undefined, message: r.error || 'Captured PNG screenshot' };
      break;
    }
    case 'pw.click': {
      const r = await playwrightService.click({
        testId: args.testId ? String(args.testId) : undefined,
        label: args.label ? String(args.label) : undefined,
        role: args.role ? String(args.role) : undefined,
        name: args.name ? String(args.name) : undefined
      });
      outcome = { success: r.ok, message: r.message };
      break;
    }
    case 'pw.fill': {
      const r = await playwrightService.fill({
        testId: args.testId ? String(args.testId) : undefined,
        label: args.label ? String(args.label) : undefined,
        value: String(args.value ?? '')
      });
      outcome = { success: r.ok, message: r.message };
      break;
    }
    case 'pw.selectOption': {
      const r = await playwrightService.selectOption({
        testId: args.testId ? String(args.testId) : undefined,
        label: args.label ? String(args.label) : undefined,
        value: String(args.value ?? '')
      });
      outcome = { success: r.ok, message: r.message };
      break;
    }
    case 'pw.movePointer': {
      const r = await playwrightService.movePointer(Number(args.x ?? 0), Number(args.y ?? 0));
      outcome = { success: r.ok, message: r.message };
      break;
    }
    case 'pw.drag': {
      const r = await playwrightService.drag(
        Number(args.fromX ?? 0),
        Number(args.fromY ?? 0),
        Number(args.toX ?? 0),
        Number(args.toY ?? 0)
      );
      outcome = { success: r.ok, message: r.message };
      break;
    }
    case 'pw.uploadFile': {
      const r = await playwrightService.uploadFile(String(args.testId ?? ''), String(args.filePath ?? ''));
      outcome = { success: r.ok, message: r.message };
      break;
    }
    case 'pw.switchWorkspace': {
      const r = await playwrightService.switchWorkspace(String(args.workspace ?? ''));
      outcome = { success: r.ok, message: r.message };
      break;
    }
    case 'pw.readValue': {
      const r = await playwrightService.readValue(String(args.testId ?? ''));
      outcome = { success: r.ok, data: { value: r.value }, message: r.message };
      break;
    }
    case 'pw.getConsoleErrors': {
      const errs = sessionManager.getConsoleErrors();
      outcome = { success: true, data: { consoleErrors: errs }, message: `${errs.length} console error(s) recorded` };
      break;
    }
    case 'pw.verifyResult': {
      const r = await playwrightService.verifyResult(String(args.testId ?? ''), String(args.expectedText ?? ''));
      outcome = { success: r.ok && r.matched, data: { matched: r.matched, actual: r.actual }, message: r.message };
      break;
    }
    default:
      outcome = { success: false, message: `Unhandled tool ${toolId}` };
  }

  sessionManager.appendLog({
    origin: 'playwright-browser',
    action: toolId,
    args,
    status: outcome.success ? 'ok' : 'error',
    message: outcome.message,
    durationMs: Date.now() - started
  });

  return outcome;
}
