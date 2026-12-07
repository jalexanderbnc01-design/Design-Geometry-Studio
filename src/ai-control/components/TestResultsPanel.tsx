import React from 'react';
import { Play, AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { useAiControl } from '../AiControlContext';

export function TestResultsPanel() {
  const { testResults, sessionStatus, isRunningTests, triggerTestSuite } = useAiControl();

  return (
    <div className="p-2.5 space-y-2.5 text-[11px]">
      <div className="flex items-center justify-between gap-2">
        <div className="text-[10px] font-mono text-[#a4adb8]">PLAYWRIGHT TEST RUNNER</div>
        <button
          data-testid="btn-run-all-tests"
          aria-label="Run Playwright test suite"
          disabled={isRunningTests}
          onClick={() => triggerTestSuite()}
          className="px-2.5 py-1 bg-[#83ded0] text-[#10211e] font-bold rounded text-[10px] flex items-center gap-1 disabled:opacity-40"
        >
          <Play className="w-3 h-3" /> {isRunningTests ? 'Running...' : 'Run All Suites'}
        </button>
      </div>

      {!sessionStatus.playwrightAvailable && (
        <div className="p-2 bg-[#29251f] border border-[#62533d] rounded text-[10px] text-[#e9ba80] space-y-1">
          <div className="flex items-center gap-1 font-semibold">
            <Info className="w-3.5 h-3.5 shrink-0" /> Local Playwright Runtime Required
          </div>
          <div>
            Browser test binaries are unavailable in this container environment. Export project locally and run{' '}
            <code className="font-mono bg-[#14171a] px-1 rounded">npx playwright install chromium &amp;&amp; npm run test:e2e</code>.
          </div>
        </div>
      )}

      <div className="space-y-1.5 max-h-[280px] overflow-y-auto">
        {testResults.length === 0 ? (
          <div className="p-3 border border-dashed border-[#343940] rounded text-center text-[#a4adb8] text-[10px]">
            Click &quot;Run All Suites&quot; to check Playwright runner status or execute tests across all 11 workspaces.
          </div>
        ) : (
          testResults.map(res => (
            <div key={res.id} className="p-2 bg-[#14171b] border border-[#343940] rounded space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] text-[#e7e9ed]">{res.suiteName}</span>
                <span
                  className={`font-mono text-[9px] px-1.5 py-0.5 rounded border uppercase ${
                    res.status === 'passed'
                      ? 'border-[#3c625b] text-[#b3db83] bg-[#172b28]'
                      : res.status === 'failed'
                      ? 'border-[#7c3c3c] text-[#f2a3a3] bg-[#2d1a1a]'
                      : 'border-[#62533d] text-[#e9ba80] bg-[#29251f]'
                  }`}
                >
                  {res.status === 'passed' ? (
                    <span className="inline-flex items-center gap-0.5">
                      <CheckCircle2 className="w-2.5 h-2.5" /> PASSED
                    </span>
                  ) : res.status === 'failed' ? (
                    <span className="inline-flex items-center gap-0.5">
                      <AlertCircle className="w-2.5 h-2.5" /> FAILED
                    </span>
                  ) : (
                    res.status.toUpperCase()
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between font-mono text-[9px] text-[#a4adb8]">
                <span>
                  Assertions: {res.assertionsPassed}/{res.assertionsTotal}
                </span>
                <span>Duration: {res.durationMs}ms</span>
              </div>
              {res.errorDetail && <div className="text-[10px] text-[#e9ba80]">{res.errorDetail}</div>}
              {res.consoleErrors.length > 0 && (
                <div className="text-[9px] font-mono text-[#f2a3a3] border-t border-[#242930] pt-1">
                  Console Errors: {res.consoleErrors.join(' | ')}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
