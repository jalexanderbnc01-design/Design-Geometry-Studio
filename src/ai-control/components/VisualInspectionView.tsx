import React from 'react';
import { Eye, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useAiControl } from '../AiControlContext';

export function VisualInspectionView() {
  const { latestScreenshotUrl, visualReport, isRunning, triggerVisualInspection } = useAiControl();

  const imgSrc = visualReport?.screenshotDataUrl || latestScreenshotUrl;

  return (
    <div className="p-2.5 space-y-2.5 text-[11px]">
      <div className="flex items-center justify-between gap-2">
        <div className="text-[10px] font-mono text-[#a4adb8]">
          MULTIMODAL UI &amp; VIEWPORT AUDIT
        </div>
        <button
          data-testid="btn-run-visual-audit"
          aria-label="Run Gemini visual inspection audit"
          disabled={isRunning}
          onClick={triggerVisualInspection}
          className="px-2.5 py-1 bg-[#83ded0] text-[#10211e] font-bold rounded text-[10px] flex items-center gap-1 disabled:opacity-40"
        >
          <Eye className="w-3 h-3" /> Inspect Screenshot
        </button>
      </div>

      {imgSrc ? (
        <div className="bg-[#0e1114] border border-[#343940] rounded p-1.5">
          <div className="text-[9px] font-mono text-[#a4adb8] mb-1">
            SOURCE: {visualReport?.source || 'snapshot'} {visualReport ? `· ${visualReport.timestamp}` : ''}
          </div>
          <img
            src={imgSrc}
            alt="Captured workspace screenshot"
            className="w-full max-h-[190px] object-contain rounded border border-[#242930]"
          />
        </div>
      ) : (
        <div className="p-4 text-center border border-dashed border-[#343940] rounded text-[#a4adb8] text-[10px]">
          No screenshot captured yet. Click &quot;Inspect Screenshot&quot; to capture the active viewport and analyze layout, contrast, clipping, and controls via Gemini.
        </div>
      )}

      {visualReport && (
        <div className="space-y-2">
          <div className="p-2 bg-[#14171b] border border-[#343940] rounded text-[11px] text-[#e7e9ed]">
            {visualReport.summary}
          </div>

          {visualReport.issues.length === 0 ? (
            <div className="p-2 bg-[#172b28] border border-[#3c625b] rounded text-[#b3db83] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>Zero UI layout, clipping, or visibility issues detected.</span>
            </div>
          ) : (
            <div className="space-y-1.5 max-h-[200px] overflow-y-auto">
              {visualReport.issues.map(issue => (
                <div
                  key={issue.id}
                  className="p-2 bg-[#1b1917] border border-[#62533d] rounded space-y-0.5"
                >
                  <div className="flex items-center justify-between font-mono text-[9px]">
                    <span className="text-[#e9ba80] flex items-center gap-1 uppercase">
                      <AlertTriangle className="w-3 h-3" /> {issue.category}
                    </span>
                    <span className="uppercase px-1 rounded border border-[#62533d] text-[#e9ba80]">
                      {issue.severity}
                    </span>
                  </div>
                  <div className="text-[#e7e9ed] font-medium">{issue.description}</div>
                  <div className="text-[10px] text-[#a4adb8]">
                    Control: <span className="font-mono text-[#83ded0]">{issue.affectedControlId}</span> · Fix: {issue.recommendation}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
