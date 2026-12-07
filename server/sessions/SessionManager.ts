import type { ExecutionLogEntry, PlaywrightSessionStatus } from '../../src/contracts/aiControlContracts.ts';

class AiSessionManager {
  private sessionId: string | null = null;
  private targetUrl: string | null = null;
  private consoleErrors: string[] = [];
  private logs: ExecutionLogEntry[] = [];
  private abortControllers = new Map<string, AbortController>();
  private lastError: string | null = null;

  public getStatus(playwrightAvailable: boolean, connected: boolean): PlaywrightSessionStatus {
    const isContainer = Boolean(process.env.K_SERVICE || process.env.CLOUD_RUN_JOB || !playwrightAvailable);
    return {
      playwrightAvailable,
      connected,
      sessionId: this.sessionId,
      targetUrl: this.targetUrl,
      lastError: this.lastError,
      runtimeEnvironment: isContainer ? 'container-headless-restricted' : 'local-node'
    };
  }

  public setSession(sessionId: string | null, targetUrl: string | null, error: string | null = null): void {
    this.sessionId = sessionId;
    this.targetUrl = targetUrl;
    this.lastError = error;
  }

  public setLastError(error: string | null): void {
    this.lastError = error;
  }

  public recordConsoleError(msg: string): void {
    this.consoleErrors.push(msg);
    if (this.consoleErrors.length > 200) {
      this.consoleErrors = this.consoleErrors.slice(-200);
    }
  }

  public getConsoleErrors(): string[] {
    return [...this.consoleErrors];
  }

  public clearConsoleErrors(): void {
    this.consoleErrors = [];
  }

  public appendLog(entry: Omit<ExecutionLogEntry, 'id' | 'timestamp'>): ExecutionLogEntry {
    const full: ExecutionLogEntry = {
      id: `srv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      ...entry
    };
    this.logs.push(full);
    if (this.logs.length > 250) {
      this.logs = this.logs.slice(-250);
    }
    return full;
  }

  public getLogs(): ExecutionLogEntry[] {
    return [...this.logs];
  }

  public createAbortController(runId: string): AbortController {
    const ac = new AbortController();
    this.abortControllers.set(runId, ac);
    return ac;
  }

  public cancelAll(): number {
    let count = 0;
    for (const ac of this.abortControllers.values()) {
      if (!ac.signal.aborted) {
        ac.abort();
        count++;
      }
    }
    this.abortControllers.clear();
    return count;
  }
}

export const sessionManager = new AiSessionManager();
