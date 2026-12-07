import React, { useState } from 'react';
import { Trash2, ArrowLeftRight } from 'lucide-react';
import { useProject } from '../store/ProjectContext';
import { edgeLengthMm } from '../utilities/geometryMath';
import { SliderControl, ToggleControl, SelectControl, ExternalEngineButton } from '../components/EngineeringControl';

export function SewingInspector() {
  const {
    regions,
    width,
    height,
    physicalW,
    physicalH,
    seams,
    setSeams,
    sewingSettings,
    setSewingSettings,
    notify
  } = useProject();

  const [seamGroupName, setSeamGroupName] = useState('Side Seams');
  const [seamType, setSeamType] = useState<'plain' | 'flatlock' | 'overlock'>('plain');
  const [allowanceMm, setAllowanceMm] = useState(10);

  const edgeA = sewingSettings.selectedEdge || (regions[0] ? { panel: regions[0].id, edge: 0 } : null);
  const edgeB = sewingSettings.pendingPartnerEdge || (regions[1] ? { panel: regions[1].id, edge: 0 } : null);

  const computeEdgeLen = (ref: { panel: string; edge: number } | null) => {
    if (!ref) return { value: 0, unit: 'px' as const };
    const r = regions.find(reg => reg.id === ref.panel);
    if (!r || r.outer.length < 2) return { value: 0, unit: 'px' as const };
    const a = r.outer[ref.edge % r.outer.length];
    const b = r.outer[(ref.edge + 1) % r.outer.length];
    return edgeLengthMm(a, b, physicalW, physicalH, width, height);
  };

  const handleCreateSeam = () => {
    if (!edgeA || !edgeB) {
      notify('Select Edge A and Partner Edge B first');
      return;
    }
    if (edgeA.panel === edgeB.panel && edgeA.edge === edgeB.edge) {
      notify('Cannot sew an edge to itself');
      return;
    }
    const newSeam = {
      id: 'SM_' + Date.now().toString(36).slice(-4).toUpperCase(),
      groupName: seamGroupName || 'General',
      a: edgeA,
      b: edgeB,
      direction: 'forward' as const,
      seamType,
      allowanceMm
    };
    setSeams([...seams, newSeam]);
    setSewingSettings({ selectedEdge: null, pendingPartnerEdge: null });
    notify(`Paired ${edgeA.panel}#${edgeA.edge + 1} ↔ ${edgeB.panel}#${edgeB.edge + 1}`);
  };

  const lenA = computeEdgeLen(edgeA);
  const lenB = computeEdgeLen(edgeB);
  const stageDelta = Math.abs(lenA.value - lenB.value);

  return (
    <div className="p-3.5 space-y-3.5">
      {/* Edge Pairing Builder */}
      <div className="p-3 bg-[#15181c] border border-[#343940] rounded space-y-2.5">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.6px] m-0">Interactive Seam Pairing</h2>
        <p className="text-[10px] text-[#a4adb8] m-0">
          Click two panel edges directly on the canvas or configure indices below.
        </p>

        <div className="grid grid-cols-2 gap-2 text-[11px]">
          <div className="p-2 bg-[#121518] border border-[#4b4133] rounded space-y-1">
            <div className="text-[9px] font-mono text-[#e9ba80]">EDGE A</div>
            <select
              value={edgeA?.panel || ''}
              onChange={e => setSewingSettings({ selectedEdge: { panel: e.target.value, edge: edgeA?.edge || 0 } })}
              className="w-full bg-[#1b1e23] border border-[#343940] rounded px-1 py-0.5 text-[10px]"
            >
              {regions.map(r => (
                <option key={r.id} value={r.id}>
                  {r.id}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              value={(edgeA?.edge ?? 0) + 1}
              onChange={e =>
                edgeA && setSewingSettings({ selectedEdge: { panel: edgeA.panel, edge: Math.max(0, Number(e.target.value) - 1) } })
              }
              className="w-full bg-[#1b1e23] border border-[#343940] rounded px-1.5 py-0.5 font-mono text-[10px]"
            />
            <div className="font-mono text-[10px] text-[#a4adb8]">
              {lenA.value.toFixed(1)} {lenA.unit}
            </div>
          </div>

          <div className="p-2 bg-[#121518] border border-[#3c625b] rounded space-y-1">
            <div className="text-[9px] font-mono text-[#b3db83]">PARTNER EDGE B</div>
            <select
              value={edgeB?.panel || ''}
              onChange={e =>
                setSewingSettings({ pendingPartnerEdge: { panel: e.target.value, edge: edgeB?.edge || 0 } })
              }
              className="w-full bg-[#1b1e23] border border-[#343940] rounded px-1 py-0.5 text-[10px]"
            >
              {regions.map(r => (
                <option key={r.id} value={r.id}>
                  {r.id}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              value={(edgeB?.edge ?? 0) + 1}
              onChange={e =>
                edgeB &&
                setSewingSettings({
                  pendingPartnerEdge: { panel: edgeB.panel, edge: Math.max(0, Number(e.target.value) - 1) }
                })
              }
              className="w-full bg-[#1b1e23] border border-[#343940] rounded px-1.5 py-0.5 font-mono text-[10px]"
            />
            <div className="font-mono text-[10px] text-[#a4adb8]">
              {lenB.value.toFixed(1)} {lenB.unit}
            </div>
          </div>
        </div>

        <div className="text-[10px] font-mono text-[#a4adb8] flex justify-between">
          <span>Staged Edge Delta:</span>
          <span className={stageDelta > sewingSettings.lengthToleranceMm ? 'text-[#e9ba80]' : 'text-[#b3db83]'}>
            Δ {stageDelta.toFixed(1)} {lenA.unit}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] text-[#a4adb8] mb-0.5">Seam Group</label>
            <input
              value={seamGroupName}
              onChange={e => setSeamGroupName(e.target.value)}
              className="w-full bg-[#121518] border border-[#343940] rounded px-2 py-1 text-[11px]"
            />
          </div>
          <SelectControl
            label="Stitch Type"
            value={seamType}
            options={[
              { label: 'Plain Lockstitch', value: 'plain' },
              { label: 'Flatlock', value: 'flatlock' },
              { label: 'Overlock / Serger', value: 'overlock' }
            ]}
            onChange={v => setSeamType(v as 'plain' | 'flatlock' | 'overlock')}
          />
        </div>

        <SliderControl
          label="Seam Allowance"
          value={allowanceMm}
          min={0}
          max={30}
          unit=" mm"
          onChange={setAllowanceMm}
        />

        <button
          onClick={handleCreateSeam}
          className="w-full py-1.5 bg-[#83ded0] text-[#10211e] font-bold rounded text-[11px]"
        >
          ＋ Pair Edges into Seam
        </button>
      </div>

      {/* Recorded Seams & Length Comparison */}
      <div className="p-3 bg-[#15181c] border border-[#343940] rounded space-y-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.6px] m-0">Seam Relationships ({seams.length})</h2>
        {seams.length === 0 ? (
          <div className="text-[11px] text-[#a4adb8] py-2">No seams paired yet.</div>
        ) : (
          <div className="space-y-1.5 max-h-48 overflow-y-auto">
            {seams.map(s => {
              const lA = computeEdgeLen(s.a);
              const lB = computeEdgeLen(s.b);
              const delta = Math.abs(lA.value - lB.value);
              const warn = delta > sewingSettings.lengthToleranceMm;
              return (
                <div key={s.id} className="p-2 bg-[#121518] border border-[#343940] rounded text-[10px] space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[#83ded0]">
                      {s.a.panel}#{s.a.edge + 1} ↔ {s.b.panel}#{s.b.edge + 1}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() =>
                          setSeams(
                            seams.map(item =>
                              item.id === s.id
                                ? { ...item, direction: item.direction === 'forward' ? 'reverse' : 'forward' }
                                : item
                            )
                          )
                        }
                        title="Flip stitch direction"
                        className="text-[#a4adb8] hover:text-[#83ded0]"
                      >
                        <ArrowLeftRight className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => setSeams(seams.filter(item => item.id !== s.id))}
                        className="text-[#e9ba80]"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  <div className="flex justify-between font-mono text-[#a4adb8]">
                    <span>
                      {s.groupName} · {s.seamType} · {s.direction}
                    </span>
                    <span className={warn ? 'text-[#e9ba80]' : 'text-[#b3db83]'}>
                      Δ {delta.toFixed(1)} {lA.unit}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <ToggleControl
          label="Show Seam Bridge Lines"
          checked={sewingSettings.showSeamLines}
          onChange={v => setSewingSettings({ showSeamLines: v })}
        />
        <ToggleControl
          label="Show Allowance Offset"
          checked={sewingSettings.showAllowanceOverlay}
          onChange={v => setSewingSettings({ showAllowanceOverlay: v })}
        />
        <SliderControl
          label="Length Mismatch Tolerance"
          value={sewingSettings.lengthToleranceMm}
          min={1}
          max={25}
          unit=" mm"
          onChange={v => setSewingSettings({ lengthToleranceMm: v })}
        />

        <div className="pt-2 border-t border-[#343940]">
          <ExternalEngineButton specId="sew.autoSolve" label="Run Virtual Stitch Relaxation" />
        </div>
      </div>
    </div>
  );
}
