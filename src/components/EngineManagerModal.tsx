import React from 'react';
import { X, Cpu, Globe, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useProject } from '../store/ProjectContext';

export function EngineManagerModal() {
  const { engines, updateEngineConfig, engineModalOpen, setEngineModalOpen, notify } = useProject();

  if (!engineModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <div className="bg-[#1b1e23] border border-[#343940] rounded-lg w-full max-w-4xl max-h-[85vh] flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#343940] bg-[#171a1e]">
          <div className="flex items-center gap-2.5">
            <Cpu className="w-4 h-4 text-[#83ded0]" />
            <div>
              <h2 className="text-sm font-semibold text-[#e7e9ed] m-0">Engineering Engines &amp; Future Integration Manager</h2>
              <p className="text-[11px] text-[#a4adb8] m-0">
                Native browser pipelines run locally; external WASM, Python, ComfyUI &amp; Blender bridges require explicit setup.
              </p>
            </div>
          </div>
          <button
            onClick={() => setEngineModalOpen(false)}
            className="p-1.5 rounded bg-[#25292f] border border-[#343940] hover:border-[#83ded0] text-[#a4adb8]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {engines.map(eng => {
            const isNative = eng.status === 'Native' || eng.status === 'Ready';
            return (
              <div key={eng.id} className="p-3 bg-[#14171b] border border-[#343940] rounded flex flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-[#e7e9ed] flex items-center gap-1.5">
                      {isNative ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#b3db83]" />
                      ) : (
                        <AlertCircle className="w-3.5 h-3.5 text-[#e9ba80]" />
                      )}
                      <span>{eng.name}</span>
                    </div>
                    <div className="text-[10px] text-[#a4adb8] mt-0.5">
                      {eng.category} · v{eng.version} · {eng.connectionType}
                    </div>
                  </div>
                  <span
                    className={`font-mono text-[10px] px-2 py-0.5 rounded border whitespace-nowrap ${
                      isNative
                        ? 'border-[#3c625b] text-[#b3db83] bg-[#172b28]'
                        : 'border-[#62533d] text-[#e9ba80] bg-[#29251f]'
                    }`}
                  >
                    {eng.status}
                  </span>
                </div>

                <div className="text-[11px] text-[#a4adb8]">
                  <span className="text-[#e7e9ed] font-medium">Operations: </span>
                  {eng.supportedOperations.join(', ')}
                </div>

                <div className="text-[10px] font-mono text-[#a4adb8]">
                  Deps: {eng.dependencies.join(', ')}
                </div>

                {eng.connectionType === 'Remote Bridge' && (
                  <div className="flex items-center gap-1.5 pt-1">
                    <Globe className="w-3 h-3 text-[#83ded0] shrink-0" />
                    <input
                      value={eng.endpointUrl || ''}
                      onChange={e => updateEngineConfig(eng.id, { endpointUrl: e.target.value })}
                      placeholder="Endpoint URL (e.g. ws://127.0.0.1:8188)"
                      className="flex-1 bg-[#1b1e23] border border-[#343940] rounded px-2 py-1 text-[11px] font-mono text-[#e7e9ed]"
                    />
                    <button
                      onClick={() => notify(`${eng.name} bridge unreachable (no local daemon configured)`)}
                      className="px-2 py-1 bg-[#25292f] border border-[#343940] rounded hover:border-[#83ded0] text-[10px]"
                    >
                      Ping
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
