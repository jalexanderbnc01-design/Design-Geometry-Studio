import fs from 'node:fs';
import crypto from 'node:crypto';
import { sessionManager } from '../sessions/SessionManager.ts';
import { validateApprovedUrl, resolveAuthorizedUploadPath } from '../security/AuthAndUrlGuard.ts';

interface PlaywrightModuleLike {
  chromium: {
    launch: (options?: Record<string, unknown>) => Promise<BrowserLike>;
  };
}

interface BrowserLike {
  newContext: (options?: Record<string, unknown>) => Promise<BrowserContextLike>;
  close: () => Promise<void>;
}

interface BrowserContextLike {
  newPage: () => Promise<PageLike>;
  close: () => Promise<void>;
}

interface LocatorLike {
  first: () => LocatorLike;
  click: (options?: Record<string, unknown>) => Promise<void>;
  fill: (value: string) => Promise<void>;
  selectOption: (value: string) => Promise<void>;
  setInputFiles: (files: string) => Promise<void>;
  inputValue: () => Promise<string>;
  textContent: () => Promise<string | null>;
  isEnabled: () => Promise<boolean>;
  isVisible: () => Promise<boolean>;
  boundingBox: () => Promise<{ x: number; y: number; width: number; height: number } | null>;
}

interface PageLike {
  goto: (url: string, options?: Record<string, unknown>) => Promise<unknown>;
  screenshot: (options?: Record<string, unknown>) => Promise<Buffer>;
  getByTestId: (id: string) => LocatorLike;
  getByRole: (role: string, options?: Record<string, unknown>) => LocatorLike;
  getByLabel: (label: string) => LocatorLike;
  locator: (selector: string) => LocatorLike;
  mouse: {
    move: (x: number, y: number) => Promise<void>;
    down: () => Promise<void>;
    up: () => Promise<void>;
  };
  accessibility?: {
    snapshot: () => Promise<unknown>;
  };
  on: (event: string, listener: (...args: unknown[]) => void) => void;
  evaluate: <T>(fn: () => T) => Promise<T>;
  close: () => Promise<void>;
}

class PlaywrightService {
  private pwModule: PlaywrightModuleLike | null = null;
  private browser: BrowserLike | null = null;
  private context: BrowserContextLike | null = null;
  private page: PageLike | null = null;
  private probed = false;
  private availabilityError: string | null = null;

  public async checkAvailability(): Promise<{ available: boolean; reason: string | null }> {
    if (this.pwModule) {
      return { available: true, reason: null };
    }
    if (this.probed && this.availabilityError) {
      return { available: false, reason: this.availabilityError };
    }

    this.probed = true;
    try {
      const modName = 'playwright';
      const loaded = (await import(modName)) as unknown as PlaywrightModuleLike;
      if (!loaded || !loaded.chromium) {
        this.availabilityError = 'Playwright package loaded without Chromium launcher.';
        return { available: false, reason: this.availabilityError };
      }
      this.pwModule = loaded;
      this.availabilityError = null;
      return { available: true, reason: null };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.availabilityError =
        msg.includes('Cannot find package') || msg.includes('ERR_MODULE_NOT_FOUND')
          ? 'Playwright package is not installed in this cloud runtime. Install locally via "npm i -D playwright @playwright/test && npx playwright install chromium".'
          : `Playwright unavailable: ${msg}`;
      sessionManager.setLastError(this.availabilityError);
      return { available: false, reason: this.availabilityError };
    }
  }

  public isConnected(): boolean {
    return Boolean(this.browser && this.page);
  }

  public async startSession(targetUrl: string, headless = true): Promise<{ ok: boolean; sessionId?: string; error?: string }> {
    const urlCheck = validateApprovedUrl(targetUrl);
    if (!urlCheck.ok) {
      sessionManager.setLastError(urlCheck.reason);
      return { ok: false, error: urlCheck.reason };
    }

    const avail = await this.checkAvailability();
    if (!avail.available || !this.pwModule) {
      return { ok: false, error: avail.reason || 'Playwright runtime unavailable' };
    }

    try {
      await this.stopSession();
      this.browser = await this.pwModule.chromium.launch({ headless });
      this.context = await this.browser.newContext({ viewport: { width: 1440, height: 900 } });
      this.page = await this.context.newPage();

      sessionManager.clearConsoleErrors();
      this.page.on('console', (msg: unknown) => {
        const entry = msg as { type?: () => string; text?: () => string };
        if (entry?.type?.() === 'error') {
          sessionManager.recordConsoleError(entry.text?.() || 'Unknown console error');
        }
      });
      this.page.on('pageerror', (err: unknown) => {
        sessionManager.recordConsoleError(err instanceof Error ? err.message : String(err));
      });

      await this.page.goto(urlCheck.url, { waitUntil: 'networkidle', timeout: 25000 });
      const sid = crypto.randomUUID();
      sessionManager.setSession(sid, urlCheck.url, null);
      sessionManager.appendLog({
        origin: 'playwright-browser',
        action: 'session.start',
        args: { targetUrl: urlCheck.url, headless },
        status: 'ok',
        message: `Connected Chromium session ${sid}`
      });
      return { ok: true, sessionId: sid };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      await this.stopSession();
      sessionManager.setLastError(`Failed to launch Chromium browser process: ${message}`);
      return { ok: false, error: message };
    }
  }

  public async stopSession(): Promise<void> {
    try {
      if (this.context) await this.context.close();
      if (this.browser) await this.browser.close();
    } catch {
      // ignore close errors
    } finally {
      this.page = null;
      this.context = null;
      this.browser = null;
      sessionManager.setSession(null, null);
    }
  }

  public async captureScreenshot(): Promise<{ ok: boolean; dataUrl?: string; error?: string }> {
    if (!this.page) {
      return {
        ok: false,
        error: 'No active Playwright browser session. Start a local Playwright session or capture a client canvas snapshot.'
      };
    }
    try {
      const buf = await this.page.screenshot({ type: 'png', fullPage: false });
      return { ok: true, dataUrl: `data:image/png;base64,${buf.toString('base64')}` };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    }
  }

  public async inspectElements(testId?: string): Promise<{ ok: boolean; data?: unknown; error?: string }> {
    if (!this.page) {
      return { ok: false, error: 'Playwright browser session not connected' };
    }
    try {
      if (testId) {
        const loc = this.page.getByTestId(testId).first();
        const visible = await loc.isVisible();
        const enabled = await loc.isEnabled();
        const box = await loc.boundingBox();
        const text = await loc.textContent();
        return { ok: true, data: { testId, visible, enabled, box, text } };
      }
      const summary = await this.page.evaluate(() => {
        const els = Array.from(document.querySelectorAll('[data-testid]'));
        return els.map(el => ({
          testId: el.getAttribute('data-testid'),
          tag: el.tagName.toLowerCase(),
          ariaLabel: el.getAttribute('aria-label'),
          disabled: (el as HTMLButtonElement).disabled || false
        }));
      });
      return { ok: true, data: summary };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    }
  }

  public async accessibilitySnapshot(): Promise<{ ok: boolean; data?: unknown; error?: string }> {
    if (!this.page) {
      return { ok: false, error: 'Playwright browser session not connected' };
    }
    try {
      if (this.page.accessibility?.snapshot) {
        const snap = await this.page.accessibility.snapshot();
        return { ok: true, data: snap };
      }
      const ariaSummary = await this.page.evaluate(() => {
        return Array.from(document.querySelectorAll('[aria-label], [role], button, input, select')).map(el => ({
          tag: el.tagName.toLowerCase(),
          role: el.getAttribute('role'),
          ariaLabel: el.getAttribute('aria-label'),
          testId: el.getAttribute('data-testid')
        }));
      });
      return { ok: true, data: ariaSummary };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    }
  }

  private resolveSemanticLocator(target: { testId?: string; role?: string; name?: string; label?: string }): LocatorLike | null {
    if (!this.page) return null;
    if (target.testId) return this.page.getByTestId(target.testId).first();
    if (target.label) return this.page.getByLabel(target.label).first();
    if (target.role) return this.page.getByRole(target.role, target.name ? { name: target.name } : undefined).first();
    return null;
  }

  public async click(target: { testId?: string; role?: string; name?: string; label?: string }): Promise<{ ok: boolean; message: string }> {
    const loc = this.resolveSemanticLocator(target);
    if (!loc) return { ok: false, message: 'No active session or missing semantic locator (testId/role/label)' };
    await loc.click({ timeout: 8000 });
    return { ok: true, message: `Clicked control ${target.testId || target.label || target.name || target.role}` };
  }

  public async fill(target: { testId?: string; label?: string; value: string }): Promise<{ ok: boolean; message: string }> {
    const loc = this.resolveSemanticLocator(target);
    if (!loc) return { ok: false, message: 'No active session or missing semantic locator' };
    await loc.fill(target.value);
    return { ok: true, message: `Filled ${target.testId || target.label} with "${target.value}"` };
  }

  public async selectOption(target: { testId?: string; label?: string; value: string }): Promise<{ ok: boolean; message: string }> {
    const loc = this.resolveSemanticLocator(target);
    if (!loc) return { ok: false, message: 'No active session or missing semantic locator' };
    await loc.selectOption(target.value);
    return { ok: true, message: `Selected option "${target.value}" on ${target.testId || target.label}` };
  }

  public async movePointer(x: number, y: number): Promise<{ ok: boolean; message: string }> {
    if (!this.page) return { ok: false, message: 'Playwright session not connected' };
    await this.page.mouse.move(x, y);
    return { ok: true, message: `Moved pointer to (${x}, ${y})` };
  }

  public async drag(fromX: number, fromY: number, toX: number, toY: number): Promise<{ ok: boolean; message: string }> {
    if (!this.page) return { ok: false, message: 'Playwright session not connected' };
    await this.page.mouse.move(fromX, fromY);
    await this.page.mouse.down();
    await this.page.mouse.move(toX, toY);
    await this.page.mouse.up();
    return { ok: true, message: `Dragged pointer from (${fromX},${fromY}) to (${toX},${toY})` };
  }

  public async uploadFile(testId: string, filePath: string): Promise<{ ok: boolean; message: string }> {
    if (!this.page) return { ok: false, message: 'Playwright session not connected' };
    const safePath = resolveAuthorizedUploadPath(filePath);
    if (!safePath.ok) return { ok: false, message: safePath.reason };
    if (!fs.existsSync(safePath.resolved)) {
      return { ok: false, message: `Authorized file not found: ${safePath.resolved}` };
    }
    await this.page.getByTestId(testId).first().setInputFiles(safePath.resolved);
    return { ok: true, message: `Uploaded authorized file to ${testId}` };
  }

  public async switchWorkspace(workspace: string): Promise<{ ok: boolean; message: string }> {
    return this.click({ testId: `nav-step-${workspace}` });
  }

  public async readValue(testId: string): Promise<{ ok: boolean; value?: string | null; message: string }> {
    if (!this.page) return { ok: false, message: 'Playwright session not connected' };
    const loc = this.page.getByTestId(testId).first();
    try {
      const val = await loc.inputValue();
      return { ok: true, value: val, message: `Read input value from ${testId}` };
    } catch {
      const text = await loc.textContent();
      return { ok: true, value: text, message: `Read text value from ${testId}` };
    }
  }

  public async verifyResult(testId: string, expectedText: string): Promise<{ ok: boolean; matched: boolean; actual: string | null; message: string }> {
    const res = await this.readValue(testId);
    if (!res.ok) return { ok: false, matched: false, actual: null, message: res.message };
    const actual = res.value ?? '';
    const matched = actual.includes(expectedText);
    return {
      ok: true,
      matched,
      actual,
      message: matched
        ? `Verified ${testId} contains "${expectedText}"`
        : `Assertion mismatch on ${testId}: expected "${expectedText}", got "${actual}"`
    };
  }
}

export const playwrightService = new PlaywrightService();
