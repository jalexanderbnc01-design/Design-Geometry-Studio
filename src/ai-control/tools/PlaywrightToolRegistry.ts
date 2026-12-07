import {
  PlaywrightSessionStatus,
  PlaywrightToolSpec,
  PlannedStep,
  TestSuiteResult,
  VisualInspectionIssue
} from '../../contracts/aiControlContracts';

export const PLAYWRIGHT_TOOL_SPECS: PlaywrightToolSpec[] = [
  {
    id: 'pw.inspectElements',
    name: 'Inspect Interface Elements',
    description: 'Inspect visible DOM controls and data-testid attributes in the active browser session.',
    riskLevel: 'read-only',
    parametersSchema: { testId: { type: 'string', description: 'Optional target data-testid' } }
  },
  {
    id: 'pw.accessibilitySnapshot',
    name: 'Read Accessibility Snapshot',
    description: 'Read structured ARIA accessibility tree via Playwright.',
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
    description: 'Click an interface button or tab via semantic locator (testId, label, or role+name).',
    riskLevel: 'mutating',
    parametersSchema: {
      testId: { type: 'string', description: 'Stable data-testid' },
      label: { type: 'string', description: 'Accessible label' }
    }
  },
  {
    id: 'pw.fill',
    name: 'Fill Input',
    description: 'Fill a labeled or testId text/number input.',
    riskLevel: 'mutating',
    parametersSchema: {
      testId: { type: 'string', description: 'Stable data-testid' },
      value: { type: 'string', required: true, description: 'Text/number value' }
    }
  },
  {
    id: 'pw.selectOption',
    name: 'Select Option',
    description: 'Select a dropdown option on a <select> control.',
    riskLevel: 'mutating',
    parametersSchema: {
      testId: { type: 'string', description: 'Stable data-testid' },
      value: { type: 'string', required: true, description: 'Option value' }
    }
  },
  {
    id: 'pw.movePointer',
    name: 'Move Pointer',
    description: 'Move pointer to viewport pixel coordinates.',
    riskLevel: 'mutating',
    parametersSchema: {
      x: { type: 'number', required: true, description: 'Viewport X px' },
      y: { type: 'number', required: true, description: 'Viewport Y px' }
    }
  },
  {
    id: 'pw.drag',
    name: 'Drag Object',
    description: 'Drag mouse between two viewport coordinates.',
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
    description: 'Upload a file strictly inside public/ or test-assets/.',
    riskLevel: 'out-of-scope',
    parametersSchema: {
      testId: { type: 'string', required: true, description: 'Input testId' },
      filePath: { type: 'string', required: true, description: 'Authorized relative file path' }
    }
  },
  {
    id: 'pw.switchWorkspace',
    name: 'Switch Workspace (Browser)',
    description: 'Switch workspace tab in browser session.',
    riskLevel: 'mutating',
    parametersSchema: {
      workspace: { type: 'string', required: true, description: 'Workspace ID' }
    }
  },
  {
    id: 'pw.readValue',
    name: 'Read Control Value',
    description: 'Read current displayed text or input value of a control.',
    riskLevel: 'read-only',
    parametersSchema: {
      testId: { type: 'string', required: true, description: 'Target control data-testid' }
    }
  },
  {
    id: 'pw.getConsoleErrors',
    name: 'Inspect Console Errors',
    description: 'Read captured browser console and page error logs.',
    riskLevel: 'read-only',
    parametersSchema: {}
  },
  {
    id: 'pw.verifyResult',
    name: 'Verify UI Result',
    description: 'Assert a target control matches an expected substring.',
    riskLevel: 'read-only',
    parametersSchema: {
      testId: { type: 'string', required: true, description: 'Target testId' },
      expectedText: { type: 'string', required: true, description: 'Expected text substring' }
    }
  }
];

export function getPlaywrightToolSpec(id: string): PlaywrightToolSpec | undefined {
  return PLAYWRIGHT_TOOL_SPECS.find(t => t.id === id);
}

// Ephemeral in-memory session token (never stored in localStorage)
let memoryToken: string | null = null;
let memoryTokenExpires = 0;

export async function ensureAiSessionToken(): Promise<string> {
  if (memoryToken && Date.now() < memoryTokenExpires - 30000) {
    return memoryToken;
  }
  const resp = await fetch('/api/ai-control/auth/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  });
  if (!resp.ok) {
    throw new Error(`Failed to obtain AI control session token (${resp.status})`);
  }
  const data = (await resp.json()) as { token: string; expiresAt: number };
  memoryToken = data.token;
  memoryTokenExpires = data.expiresAt;
  return data.token;
}

async function authedPost<T>(path: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const token = await ensureAiSessionToken();
  const resp = await fetch(path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(body),
    signal
  });
  const json = await resp.json();
  if (!resp.ok) {
    throw new Error(String((json as { error?: string }).error || `Request failed (${resp.status})`));
  }
  return json as T;
}

export async function fetchSessionStatus(): Promise<
  PlaywrightSessionStatus & { geminiConfigured: boolean; approvedOrigins: string[]; availabilityReason?: string | null }
> {
  const token = await ensureAiSessionToken();
  const resp = await fetch('/api/ai-control/session/status', {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!resp.ok) throw new Error(`Status check failed (${resp.status})`);
  return resp.json();
}

export async function startPlaywrightSession(targetUrl: string, headless = true) {
  return authedPost<{ ok: boolean; sessionId?: string; error?: string }>('/api/ai-control/session/start', {
    targetUrl,
    headless
  });
}

export async function stopPlaywrightSession() {
  return authedPost<{ ok: boolean }>('/api/ai-control/session/stop', {});
}

export async function executeServerPlaywrightTool(
  toolId: string,
  args: Record<string, unknown>,
  signal?: AbortSignal
): Promise<{ success: boolean; data?: unknown; message: string }> {
  return authedPost('/api/ai-control/tools/execute', { toolId, args }, signal);
}

export async function captureServerScreenshot(): Promise<{ ok: boolean; dataUrl?: string; error?: string }> {
  const token = await ensureAiSessionToken();
  const resp = await fetch('/api/ai-control/screenshot', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` }
  });
  return resp.json();
}

export async function cancelServerOperations() {
  return authedPost<{ ok: boolean; cancelled: number }>('/api/ai-control/cancel', {});
}

export async function runPlaywrightTests(suite?: string): Promise<{ available: boolean; results: TestSuiteResult[] }> {
  return authedPost('/api/ai-control/tests/run', { suite });
}

export async function requestGeminiPlan(
  payload: Record<string, unknown>,
  signal?: AbortSignal
): Promise<{
  steps: PlannedStep[];
  assistantText: string;
  tokens: { promptTokens: number; candidateTokens: number; totalTokens: number };
  playwrightConnected: boolean;
}> {
  return authedPost('/api/ai-control/gemini/plan', payload, signal);
}

export async function requestGeminiVisualInspect(
  payload: { screenshotDataUrl: string; workspace: string; controlsSummary: unknown[] },
  signal?: AbortSignal
): Promise<{
  summary: string;
  issues: VisualInspectionIssue[];
  tokens: { promptTokens: number; candidateTokens: number; totalTokens: number };
}> {
  return authedPost('/api/ai-control/gemini/visual-inspect', payload, signal);
}

export async function captureActiveViewportSnapshot(): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 760;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = '#14171a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Header strip summary
  ctx.fillStyle = '#181b1e';
  ctx.fillRect(0, 0, canvas.width, 52);
  ctx.strokeStyle = '#343940';
  ctx.strokeRect(0, 0, canvas.width, 52);
  ctx.fillStyle = '#83ded0';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('XELIME // DESIGN GEOMETRY STUDIO V4 — ACTIVE VIEWPORT SNAPSHOT', 20, 32);

  // Try rasterizing first visible SVG inside viewport grid
  const mainSvg = document.querySelector('main svg') as SVGSVGElement | null;
  if (mainSvg) {
    const serialized = new XMLSerializer().serializeToString(mainSvg);
    const svgBlob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    await new Promise<void>(resolve => {
      const img = new Image();
      img.onload = () => {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(140, 74, 1000, 650);
        ctx.drawImage(img, 140, 74, 1000, 650);
        URL.revokeObjectURL(url);
        resolve();
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve();
      };
      img.src = url;
    });
  } else {
    ctx.fillStyle = '#a4adb8';
    ctx.font = '14px monospace';
    ctx.fillText('No SVG viewport found in main stage.', 40, 120);
  }

  return canvas.toDataURL('image/png');
}
