import React, { useRef, useState } from 'react';
import { Circle, Play, Pause, Download, Upload, Square } from 'lucide-react';
import { useAiControl } from '../AiControlContext';
import { parseWorkflowJson, serializeWorkflowJson } from '../workflows/WorkflowRecorder';
import { downloadText } from '../../services/exportService';

export function WorkflowRecorderView() {
  const {
    workflows,
    isRecordingWorkflow,
    recordingSteps,
    startWorkflowRecording,
    stopWorkflowRecording,
    playWorkflow,
    updateWorkflowStepArgs,
    addImportedWorkflow,
    isRunning,
    isPaused,
    togglePause
  } = useAiControl();

  const [selectedWfId, setSelectedWfId] = useState<string>(workflows[0]?.id || '');
  const [paramOverrides, setParamOverrides] = useState<Record<string, string>>({});
  const importInputRef = useRef<HTMLInputElement>(null);

  const selectedWf = workflows.find(w => w.id === selectedWfId) || workflows[0] || null;

  const handleExport = () => {
    if (!selectedWf) return;
    downloadText(serializeWorkflowJson(selectedWf), `${selectedWf.id}.json`, 'application/json');
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const wf = parseWorkflowJson(String(reader.result || ''));
        addImportedWorkflow(wf);
        setSelectedWfId(wf.id);
      } catch (err) {
        alert(err instanceof Error ? err.message : 'Failed to parse workflow JSON');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="p-2.5 space-y-2.5 text-[11px]">
      <div className="flex items-center justify-between gap-1.5">
        {!isRecordingWorkflow ? (
          <button
            data-testid="btn-wf-record"
            aria-label="Start recording new workflow"
            onClick={startWorkflowRecording}
            className="px-2 py-1 bg-[#25292f] border border-[#343940] rounded hover:border-[#e9ba80] text-[#e9ba80] flex items-center gap-1 text-[10px]"
          >
            <Circle className="w-2.5 h-2.5 fill-current" /> Record Workflow
          </button>
        ) : (
          <button
            data-testid="btn-wf-stop-record"
            aria-label="Save recorded workflow"
            onClick={() => {
              const created = stopWorkflowRecording();
              if (created) setSelectedWfId(created.id);
            }}
            className="px-2 py-1 bg-[#e9ba80] text-[#1b1917] font-bold rounded flex items-center gap-1 text-[10px]"
          >
            <Square className="w-2.5 h-2.5 fill-current" /> Save Recording ({recordingSteps.length})
          </button>
        )}

        <div className="flex items-center gap-1">
          <input ref={importInputRef} type="file" accept=".json,application/json" onChange={handleImport} hidden />
          <button
            onClick={() => importInputRef.current?.click()}
            className="px-2 py-1 bg-[#25292f] border border-[#343940] rounded hover:border-[#83ded0] text-[10px] flex items-center gap-1"
          >
            <Upload className="w-3 h-3" /> Import
          </button>
          <button
            onClick={handleExport}
            disabled={!selectedWf}
            className="px-2 py-1 bg-[#25292f] border border-[#343940] rounded hover:border-[#83ded0] text-[10px] flex items-center gap-1 disabled:opacity-40"
          >
            <Download className="w-3 h-3" /> JSON
          </button>
        </div>
      </div>

      <select
        data-testid="select-workflow-preset"
        aria-label="Select workflow"
        value={selectedWf?.id || ''}
        onChange={e => {
          setSelectedWfId(e.target.value);
          setParamOverrides({});
        }}
        className="w-full bg-[#121518] border border-[#343940] rounded px-2 py-1.5 text-xs text-[#e7e9ed]"
      >
        {workflows.map(w => (
          <option key={w.id} value={w.id}>
            {w.name} ({w.steps.length} steps)
          </option>
        ))}
      </select>

      {selectedWf && (
        <div className="p-2 bg-[#14171b] border border-[#343940] rounded space-y-2">
          <div className="text-[10px] text-[#a4adb8]">{selectedWf.description}</div>

          {Object.keys(selectedWf.parameters).length > 0 && (
            <div className="space-y-1 pt-1 border-t border-[#242930]">
              <div className="font-mono text-[9px] text-[#83ded0]">PARAMETERS</div>
              {Object.entries(selectedWf.parameters).map(([k, defaultVal]) => (
                <div key={k} className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-[#a4adb8] min-w-[78px]">{k}</span>
                  <input
                    value={paramOverrides[k] ?? defaultVal}
                    onChange={e => setParamOverrides(prev => ({ ...prev, [k]: e.target.value }))}
                    className="flex-1 bg-[#121518] border border-[#343940] rounded px-1.5 py-0.5 text-[10px] font-mono text-[#e7e9ed]"
                  />
                </div>
              ))}
            </div>
          )}

          <div className="space-y-1 max-h-[160px] overflow-y-auto pt-1 border-t border-[#242930]">
            {selectedWf.steps.map(st => (
              <div key={st.id} className="p-1.5 bg-[#121518] border border-[#2a2f36] rounded text-[10px] space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-[#e7e9ed]">
                    {st.order}. {st.label}
                  </span>
                  <span className="font-mono text-[9px] text-[#83ded0]">{st.toolOrCommandId}</span>
                </div>
                <input
                  value={JSON.stringify(st.args)}
                  onChange={e => {
                    try {
                      const nextArgs = JSON.parse(e.target.value) as Record<string, unknown>;
                      updateWorkflowStepArgs(selectedWf.id, st.id, nextArgs);
                    } catch {
                      // allow typing incomplete JSON until valid
                    }
                  }}
                  aria-label={`Arguments for step ${st.order}`}
                  className="w-full bg-[#0e1114] border border-[#242930] rounded px-1.5 py-0.5 font-mono text-[9px] text-[#a4adb8]"
                />
                {st.checkpoint && (
                  <div className="text-[9px] text-[#b3db83] font-mono">✓ Checkpoint: {st.checkpoint}</div>
                )}
              </div>
            ))}
          </div>

          <div className="flex items-center gap-1.5 pt-1">
            <button
              data-testid="btn-wf-play"
              aria-label="Play selected workflow"
              disabled={isRunning}
              onClick={() => playWorkflow(selectedWf.id, { ...selectedWf.parameters, ...paramOverrides })}
              className="flex-1 py-1.5 bg-[#83ded0] text-[#10211e] font-bold rounded text-[11px] flex items-center justify-center gap-1 disabled:opacity-40"
            >
              <Play className="w-3 h-3" /> Play Workflow
            </button>
            {isRunning && (
              <button
                onClick={togglePause}
                className="px-2.5 py-1.5 bg-[#25292f] border border-[#343940] rounded text-[10px] flex items-center gap-1"
              >
                <Pause className="w-3 h-3" /> {isPaused ? 'Resume' : 'Pause'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
