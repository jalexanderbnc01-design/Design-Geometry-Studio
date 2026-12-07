# XELIME — AI UI Control System Setup Guide

This document explains how to run **XELIME Design Geometry Studio V4** and its **AI UI Control System** locally (for example in Antigravity or a local Node.js workstation) with full Playwright Chromium automation and Gemini function calling.

## Architecture Overview

1. **React UI & Engineering Workspaces (`src/`)**
   - All 11 workspaces share centralized project geometry, artwork, seams, and simulation configuration in `ProjectContext`.
   - Every actionable control exposes stable `data-testid` and `aria-label` attributes cataloged in `src/ai-control/registry/ControlRegistry.ts`.

2. **Native Application Command Bridge (`src/application-bridge/CommandBridge.ts`)**
   - Executes precision CAD operations (`cmd.editCoordinates`, `cmd.verifyBoundary`, `cmd.scanGeometry`, `cmd.createArtworkLayer`, `cmd.transformArtwork`, `cmd.exportMaskPng`, `cmd.exportSvg`, `cmd.exportGarmentPackage`, etc.) directly against the shared React state without imprecise screen coordinate guessing.

3. **Node.js Playwright & Gemini Backend (`server.ts`, `server/`)**
   - **Never run Playwright inside React.** The Express server (`server.ts`) manages Playwright browser sessions (`server/playwright/PlaywrightService.ts`), session state (`server/sessions/SessionManager.ts`), security guards (`server/security/AuthAndUrlGuard.ts`), and server-side `@google/genai` function calling & multimodal visual inspection (`server/aiAgentRoutes.ts`).
   - In headless cloud containers where Chromium binaries are restricted, the backend honestly reports `playwrightAvailable: false` without simulating fake browser connections.

## Local Installation & Launch

1. **Install dependencies and Playwright Chromium:**
   ```bash
   npm install
   npm install -D playwright @playwright/test
   npx playwright install chromium
   ```

2. **Configure environment variables (`.env`):**
   ```env
   GEMINI_API_KEY="your-gemini-api-key"
   AI_CONTROL_SECRET="optional-random-32-char-secret"
   PLAYWRIGHT_APPROVED_ORIGINS="http://localhost:3000,http://127.0.0.1:3000"
   ```

3. **Start the full-stack server (Express + Vite):**
   ```bash
   npm run dev
   ```
   The app and `/api/ai-control/*` endpoints start on `http://localhost:3000`.

4. **Connect Playwright from the AI Control Panel:**
   - Click **AI Control** in the top header.
   - Enter `http://localhost:3000` in the **Playwright Browser Session** bar and click **Connect**.
   - Select any of the 7 control modes (`Observe`, `Assist`, `Execute`, `Automation`, `Testing`, `Visual Inspection`, `Development Audit`).

5. **Run Automated Playwright Test Suites:**
   ```bash
   npm run test:e2e
   ```
   Or trigger suites directly from the **Tests** tab inside the AI Control Panel when Chromium is installed locally.
