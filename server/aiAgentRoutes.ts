import { Router } from 'express';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI, Type, type FunctionDeclaration } from '@google/genai';
import {
  issueSessionToken,
  isTrustedRequestOrigin,
  requireAiAuth,
  getApprovedOrigins
} from './security/AuthAndUrlGuard.ts';
import { sessionManager } from './sessions/SessionManager.ts';
import { playwrightService } from './playwright/PlaywrightService.ts';
import { executePlaywrightTool, SERVER_PLAYWRIGHT_TOOL_SPECS } from './tool-execution/ToolExecutor.ts';
import type {
  AiControlMode,
  NativeCommandSpec,
  PlannedStep,
  TestSuiteResult,
  VisualInspectionIssue
} from '../src/contracts/aiControlContracts.ts';

const GEMINI_MODEL = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
  });
}

function toGeminiSafeName(id: string): string {
  return id.replace(/\./g, '_');
}

function fromGeminiSafeName(safeName: string): string {
  if (safeName.startsWith('cmd_')) return `cmd.${safeName.slice(4)}`;
  if (safeName.startsWith('pw_')) return `pw.${safeName.slice(3)}`;
  return safeName;
}

function buildFunctionDeclarations(
  nativeSpecs: NativeCommandSpec[],
  includePlaywright: boolean
): FunctionDeclaration[] {
  const declarations: FunctionDeclaration[] = [];

  for (const cmd of nativeSpecs) {
    const properties: Record<string, { type: Type; description: string }> = {};
    const required: string[] = [];
    for (const [k, p] of Object.entries(cmd.parametersSchema || {})) {
      properties[k] = {
        type: p.type === 'number' ? Type.NUMBER : p.type === 'boolean' ? Type.BOOLEAN : Type.STRING,
        description: p.description
      };
      if (p.required) required.push(k);
    }
    declarations.push({
      name: toGeminiSafeName(cmd.id),
      description: `[Native App Command] ${cmd.description}`,
      parameters: {
        type: Type.OBJECT,
        properties,
        required: required.length ? required : undefined
      }
    });
  }

  if (includePlaywright) {
    for (const pw of SERVER_PLAYWRIGHT_TOOL_SPECS) {
      const properties: Record<string, { type: Type; description: string }> = {};
      const required: string[] = [];
      for (const [k, p] of Object.entries(pw.parametersSchema || {})) {
        properties[k] = {
          type: p.type === 'number' ? Type.NUMBER : p.type === 'boolean' ? Type.BOOLEAN : Type.STRING,
          description: p.description
        };
        if (p.required) required.push(k);
      }
      declarations.push({
        name: toGeminiSafeName(pw.id),
        description: `[Playwright Browser Tool] ${pw.description}`,
        parameters: {
          type: Type.OBJECT,
          properties,
          required: required.length ? required : undefined
        }
      });
    }
  }

  return declarations;
}

export function createAiAgentRouter(): Router {
  const router = Router();

  router.post('/auth/session', (req, res) => {
    if (!isTrustedRequestOrigin(req)) {
      res.status(403).json({ error: 'Untrusted request origin' });
      return;
    }
    const issued = issueSessionToken();
    res.json({
      token: issued.token,
      sessionId: issued.sessionId,
      expiresAt: issued.expiresAt,
      approvedOrigins: getApprovedOrigins()
    });
  });

  router.get('/session/status', requireAiAuth, async (_req, res) => {
    const avail = await playwrightService.checkAvailability();
    const status = sessionManager.getStatus(avail.available, playwrightService.isConnected());
    const geminiConfigured = Boolean(getGeminiClient());
    res.json({
      ...status,
      geminiConfigured,
      approvedOrigins: getApprovedOrigins(),
      availabilityReason: avail.reason
    });
  });

  router.post('/session/start', requireAiAuth, async (req, res) => {
    const targetUrl = String(req.body?.targetUrl || 'http://localhost:3000');
    const headless = req.body?.headless !== false;
    const result = await playwrightService.startSession(targetUrl, headless);
    if (!result.ok) {
      res.status(400).json({ ok: false, error: result.error });
      return;
    }
    res.json({ ok: true, sessionId: result.sessionId, targetUrl });
  });

  router.post('/session/stop', requireAiAuth, async (_req, res) => {
    await playwrightService.stopSession();
    res.json({ ok: true });
  });

  router.post('/tools/inspect', requireAiAuth, async (req, res) => {
    const mode = req.body?.mode === 'accessibility' ? 'accessibility' : 'elements';
    const testId = req.body?.testId ? String(req.body.testId) : undefined;
    const result =
      mode === 'accessibility'
        ? await playwrightService.accessibilitySnapshot()
        : await playwrightService.inspectElements(testId);
    res.json(result);
  });

  router.post('/tools/execute', requireAiAuth, async (req, res) => {
    const toolId = String(req.body?.toolId || '');
    const args = (req.body?.args && typeof req.body.args === 'object' ? req.body.args : {}) as Record<string, unknown>;
    const result = await executePlaywrightTool(toolId, args);
    res.json(result);
  });

  router.post('/screenshot', requireAiAuth, async (_req, res) => {
    const result = await playwrightService.captureScreenshot();
    if (!result.ok) {
      res.status(409).json(result);
      return;
    }
    res.json(result);
  });

  router.post('/cancel', requireAiAuth, (_req, res) => {
    const cancelled = sessionManager.cancelAll();
    sessionManager.appendLog({
      origin: 'system',
      action: 'cancel',
      status: 'info',
      message: `Cancelled ${cancelled} in-flight operation(s)`
    });
    res.json({ ok: true, cancelled });
  });

  router.get('/logs', requireAiAuth, (_req, res) => {
    res.json({
      logs: sessionManager.getLogs(),
      consoleErrors: sessionManager.getConsoleErrors()
    });
  });

  router.post('/gemini/plan', requireAiAuth, async (req, res) => {
    const instruction = String(req.body?.instruction || '').trim();
    const controlMode = String(req.body?.mode || 'execute') as AiControlMode;
    const appState = (req.body?.appState || {}) as Record<string, unknown>;
    const nativeSpecs = (Array.isArray(req.body?.nativeCommands) ? req.body.nativeCommands : []) as NativeCommandSpec[];
    const controlsSummary = Array.isArray(req.body?.controlsSummary) ? req.body.controlsSummary : [];

    if (!instruction) {
      res.status(400).json({ error: 'Instruction text is required' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured in server environment secrets.'
      });
      return;
    }

    const runId = `plan-${Date.now()}`;
    const ac = sessionManager.createAbortController(runId);

    try {
      const playwrightConnected = playwrightService.isConnected();
      const filteredNative =
        controlMode === 'observe' ? nativeSpecs.filter(s => s.riskLevel === 'read-only') : nativeSpecs;
      const declarations = buildFunctionDeclarations(filteredNative, playwrightConnected);

      const systemPrompt = [
        'You are the AI UI Controller for XELIME Design Geometry Studio V4.',
        `Active control mode: ${controlMode}.`,
        controlMode === 'observe'
          ? 'STRICT OBSERVE MODE: You MUST ONLY invoke read-only inspection calls (cmd_inspectState or read-only pw_* calls). Do NOT call mutating commands.'
          : 'Prefer precision Native App Commands (cmd_*) for coordinates, region verification, layer transforms, scanning, and exports. Use Playwright UI tools only for browser/visual checks when connected.',
        'Do not execute arbitrary code or reference unregistered commands.',
        'Always conclude mutating workflows with a verification step when appropriate.'
      ].join('\n');

      const userPrompt = [
        `USER INSTRUCTION: ${instruction}`,
        `CURRENT APPLICATION STATE: ${JSON.stringify(appState)}`,
        `REGISTERED CONTROLS SAMPLE (${controlsSummary.length}): ${JSON.stringify(controlsSummary.slice(0, 30))}`
      ].join('\n\n');

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: userPrompt,
        config: {
          systemInstruction: systemPrompt,
          tools: declarations.length ? [{ functionDeclarations: declarations }] : undefined
        }
      });

      if (ac.signal.aborted) {
        res.status(499).json({ error: 'Operation cancelled by user' });
        return;
      }

      const calls = response.functionCalls || [];
      const steps: PlannedStep[] = calls.map((fc, idx) => {
        const originalId = fromGeminiSafeName(fc.name || 'cmd_inspectState');
        const isPw = originalId.startsWith('pw.');
        const nativeSpec = nativeSpecs.find(s => s.id === originalId);
        const pwSpec = SERVER_PLAYWRIGHT_TOOL_SPECS.find(s => s.id === originalId);
        const riskLevel = nativeSpec?.riskLevel || pwSpec?.riskLevel || 'mutating';

        return {
          id: `step-${Date.now()}-${idx}`,
          stepNumber: idx + 1,
          title: nativeSpec?.name || pwSpec?.name || originalId,
          origin: isPw ? 'playwright-browser' : 'native-command',
          toolOrCommandId: originalId,
          args: (fc.args && typeof fc.args === 'object' ? fc.args : {}) as Record<string, unknown>,
          riskLevel,
          status: 'pending',
          verificationCheck: `Verify post-condition of ${originalId}`
        };
      });

      const tokens = {
        promptTokens: response.usageMetadata?.promptTokenCount || 0,
        candidateTokens: response.usageMetadata?.candidatesTokenCount || 0,
        totalTokens: response.usageMetadata?.totalTokenCount || 0
      };

      sessionManager.appendLog({
        origin: 'gemini',
        action: 'gemini.plan',
        args: { mode: controlMode, stepCount: steps.length },
        status: 'ok',
        message: `Planned ${steps.length} step(s) using ${GEMINI_MODEL} (${tokens.totalTokens} tokens)`
      });

      res.json({
        steps,
        assistantText: response.text || '',
        tokens,
        playwrightConnected
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      sessionManager.appendLog({
        origin: 'gemini',
        action: 'gemini.plan',
        status: 'error',
        message: msg
      });
      res.status(500).json({ error: msg });
    }
  });

  router.post('/gemini/visual-inspect', requireAiAuth, async (req, res) => {
    const dataUrl = String(req.body?.screenshotDataUrl || '');
    const workspace = String(req.body?.workspace || 'unknown');
    const controlsSummary = Array.isArray(req.body?.controlsSummary) ? req.body.controlsSummary : [];

    const match = dataUrl.match(/^data:image\/(png|jpeg|webp);base64,(.+)$/i);
    if (!match) {
      res.status(400).json({ error: 'Valid base64 PNG/JPEG/WebP screenshot dataUrl is required' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured in server environment secrets.'
      });
      return;
    }

    try {
      const mimeType = `image/${match[1].toLowerCase()}`;
      const base64Data = match[2];

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: [
          {
            inlineData: { mimeType, data: base64Data }
          },
          {
            text: `Inspect this XELIME Design Geometry Studio screenshot (active workspace: ${workspace}). Check for overlapping panels, clipped text, invisible controls, poor contrast, alignment problems, broken viewports, or missing content. Active UI registry sample: ${JSON.stringify(
              controlsSummary.slice(0, 20)
            )}`
          }
        ],
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              issues: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    category: {
                      type: Type.STRING,
                      enum: [
                        'overlapping-panels',
                        'clipped-text',
                        'invisible-controls',
                        'poor-contrast',
                        'incorrect-alignment',
                        'broken-viewport',
                        'missing-content',
                        'unresponsive-controls',
                        'unexpected-state'
                      ]
                    },
                    severity: { type: Type.STRING, enum: ['low', 'medium', 'high'] },
                    affectedControlId: { type: Type.STRING },
                    description: { type: Type.STRING },
                    recommendation: { type: Type.STRING }
                  },
                  required: ['category', 'severity', 'affectedControlId', 'description', 'recommendation']
                }
              }
            },
            required: ['summary', 'issues']
          }
        }
      });

      const parsed = JSON.parse(response.text || '{"summary":"Inspection completed","issues":[]}') as {
        summary: string;
        issues: Omit<VisualInspectionIssue, 'id'>[];
      };

      const issues: VisualInspectionIssue[] = (parsed.issues || []).map((iss, idx) => ({
        id: `vis-${Date.now()}-${idx}`,
        ...iss
      }));

      const tokens = {
        promptTokens: response.usageMetadata?.promptTokenCount || 0,
        candidateTokens: response.usageMetadata?.candidatesTokenCount || 0,
        totalTokens: response.usageMetadata?.totalTokenCount || 0
      };

      sessionManager.appendLog({
        origin: 'gemini',
        action: 'gemini.visualInspect',
        status: 'ok',
        message: `Visual audit found ${issues.length} issue(s) (${tokens.totalTokens} tokens)`
      });

      res.json({
        summary: parsed.summary || 'Visual inspection completed.',
        issues,
        tokens
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: msg });
    }
  });

  router.post('/tests/run', requireAiAuth, async (req, res) => {
    const suiteFilter = req.body?.suite ? String(req.body.suite) : '';
    const allowedSuites = ['workspaces', 'geometry', 'artwork', 'workflows', 'exports'];
    if (suiteFilter && !allowedSuites.includes(suiteFilter)) {
      res.status(400).json({ error: 'Invalid test suite filter' });
      return;
    }

    const avail = await playwrightService.checkAvailability();
    const pwTestBin = path.resolve(process.cwd(), 'node_modules/.bin/playwright');
    if (!avail.available || !fs.existsSync(pwTestBin)) {
      const results: TestSuiteResult[] = allowedSuites.map(name => ({
        id: `suite-${name}`,
        workspace: name,
        suiteName: `tests/${name}/${name}.spec.ts`,
        status: 'unavailable',
        durationMs: 0,
        assertionsPassed: 0,
        assertionsTotal: 0,
        consoleErrors: [],
        errorDetail:
          avail.reason ||
          'Playwright test runner (@playwright/test) & Chromium binary must be installed locally to execute headless E2E tests.'
      }));
      res.json({ available: false, results });
      return;
    }

    const targetPath = suiteFilter ? `tests/${suiteFilter}` : 'tests';
    execFile(pwTestBin, ['test', targetPath, '--reporter=json'], { timeout: 60000 }, (err, stdout, stderr) => {
      if (err && !stdout) {
        res.json({
          available: true,
          results: [
            {
              id: `suite-${suiteFilter || 'all'}`,
              workspace: suiteFilter || 'all',
              suiteName: targetPath,
              status: 'failed',
              durationMs: 0,
              assertionsPassed: 0,
              assertionsTotal: 1,
              consoleErrors: [stderr || err.message],
              errorDetail: stderr || err.message
            }
          ]
        });
        return;
      }

      try {
        const jsonReport = JSON.parse(stdout) as {
          suites?: Array<{
            title: string;
            specs?: Array<{ title: string; ok: boolean; tests?: Array<{ results?: Array<{ duration: number }> }> }>;
          }>;
        };
        const parsedResults: TestSuiteResult[] = (jsonReport.suites || []).map((s, idx) => {
          const specs = s.specs || [];
          const passed = specs.filter(sp => sp.ok).length;
          return {
            id: `suite-${idx}`,
            workspace: s.title,
            suiteName: s.title,
            status: passed === specs.length ? 'passed' : 'failed',
            durationMs: specs.reduce((acc, sp) => acc + (sp.tests?.[0]?.results?.[0]?.duration || 0), 0),
            assertionsPassed: passed,
            assertionsTotal: specs.length,
            consoleErrors: sessionManager.getConsoleErrors()
          };
        });
        res.json({ available: true, results: parsedResults });
      } catch {
        res.json({
          available: true,
          results: [
            {
              id: `suite-${suiteFilter || 'all'}`,
              workspace: suiteFilter || 'all',
              suiteName: targetPath,
              status: err ? 'failed' : 'passed',
              durationMs: 0,
              assertionsPassed: err ? 0 : 1,
              assertionsTotal: 1,
              consoleErrors: stderr ? [stderr] : [],
              errorDetail: err ? err.message : undefined
            }
          ]
        });
      }
    });
  });

  return router;
}
