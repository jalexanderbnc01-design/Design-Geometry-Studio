import React from 'react';
import { useProject } from '../store/ProjectContext';
import { SliderControl, ToggleControl, SelectControl, ExternalEngineButton } from '../components/EngineeringControl';

export function PatternInspector() {
  const {
    regions,
    selectedRegionId,
    setSelectedRegionId,
    updateRegion,
    physicalW,
    physicalH,
    updatePhysical,
    patternSettings,
    setPatternSettings,
    notify
  } = useProject();

  const currentRegion = regions.find(r => r.id === selectedRegionId) || null;
  const spec = currentRegion?.pattern || { bodyRegion: '', grain: 90, allowance: 10, pieceCode: '', cutQuantity: 1 };

  const updateMeasurement = (id: string, valueMm: number) => {
    setPatternSettings({
      measurements: patternSettings.measurements.map(m => (m.id === id ? { ...m, valueMm } : m))
    });
  };

  const addNotch = () => {
    if (!currentRegion || currentRegion.outer.length < 3) return;
    const existing = currentRegion.notches || [];
    const nextIdx = existing.length % currentRegion.outer.length;
    updateRegion(
      currentRegion.id,
      {
        notches: [...existing, { id: `N${existing.length + 1}`, edgeIndex: nextIdx, t: 0.5, type: 'single' }]
      },
      `Add notch to ${currentRegion.id}`
    );
    notify(`Added notch on ${currentRegion.id} edge #${nextIdx + 1}`);
  };

  const removeNotch = (id: string) => {
    if (!currentRegion) return;
    updateRegion(
      currentRegion.id,
      { notches: (currentRegion.notches || []).filter(n => n.id !== id) },
      `Remove notch ${id}`
    );
  };

  return (
    <div className="p-3.5 space-y-3.5">
      {/* Parametric Dimensions & Grading */}
      <div className="p-3 bg-[#15181c] border border-[#343940] rounded space-y-2.5">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.6px] m-0">Canvas Physical Dimensions</h2>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] text-[#a4adb8] mb-1">Width (mm)</label>
            <input
              type="number"
              min={0}
              value={physicalW || ''}
              onChange={e => updatePhysical(Number(e.target.value), physicalH)}
              className="w-full bg-[#121518] border border-[#343940] rounded px-2 py-1 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[10px] text-[#a4adb8] mb-1">Height (mm)</label>
            <input
              type="number"
              min={0}
              value={physicalH || ''}
              onChange={e => updatePhysical(physicalW, Number(e.target.value))}
              className="w-full bg-[#121518] border border-[#343940] rounded px-2 py-1 text-xs font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <SelectControl
            label="Pattern Type"
            value={patternSettings.patternType}
            options={[
              { label: 'Print Template', value: 'print' },
              { label: 'Sewing Pattern', value: 'sewing' }
            ]}
            onChange={v => setPatternSettings({ patternType: v as 'print' | 'sewing' })}
          />
          <SelectControl
            label="Base Size"
            value={patternSettings.sizeCode}
            options={['XS', 'S', 'M', 'L', 'XL'].map(s => ({ label: `Size ${s}`, value: s }))}
            onChange={v => setPatternSettings({ sizeCode: v as 'XS' | 'S' | 'M' | 'L' | 'XL' })}
          />
        </div>

        <SliderControl
          label="Default Seam Allowance"
          value={patternSettings.defaultAllowanceMm}
          min={0}
          max={40}
          unit=" mm"
          onChange={v => setPatternSettings({ defaultAllowanceMm: v })}
        />

        <SliderControl
          label="Size Grading Increment"
          value={patternSettings.gradingStepMm}
          min={5}
          max={40}
          unit=" mm"
          onChange={v => setPatternSettings({ gradingStepMm: v })}
        />

        <SelectControl
          label="Symmetry Constraint"
          value={patternSettings.symmetryMode}
          options={[
            { label: 'No symmetry link', value: 'none' },
            { label: 'Mirror Vertical Axis (X)', value: 'mirror-x' },
            { label: 'Mirror Horizontal Axis (Y)', value: 'mirror-y' }
          ]}
          onChange={v => setPatternSettings({ symmetryMode: v as 'none' | 'mirror-x' | 'mirror-y' })}
        />
      </div>

      {/* Selected Pattern Piece */}
      <div className="p-3 bg-[#15181c] border border-[#343940] rounded space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.6px] m-0">Piece Specification</h2>
          <select
            value={selectedRegionId || ''}
            onChange={e => setSelectedRegionId(e.target.value || null)}
            className="bg-[#121518] border border-[#343940] rounded px-1.5 py-0.5 text-[10px] font-mono text-[#83ded0]"
          >
            {regions.map(r => (
              <option key={r.id} value={r.id}>
                {r.id}
              </option>
            ))}
          </select>
        </div>

        {currentRegion ? (
          <>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] text-[#a4adb8] mb-1">Body Region Tag</label>
                <input
                  value={spec.bodyRegion}
                  onChange={e =>
                    updateRegion(currentRegion.id, { pattern: { ...spec, bodyRegion: e.target.value } })
                  }
                  placeholder="e.g. LEFT_LEG"
                  className="w-full bg-[#121518] border border-[#343940] rounded px-2 py-1 text-[11px]"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[#a4adb8] mb-1">Cut Quantity</label>
                <input
                  type="number"
                  min={1}
                  value={spec.cutQuantity || 1}
                  onChange={e =>
                    updateRegion(currentRegion.id, { pattern: { ...spec, cutQuantity: Number(e.target.value) } })
                  }
                  className="w-full bg-[#121518] border border-[#343940] rounded px-2 py-1 text-[11px] font-mono"
                />
              </div>
            </div>

            <SliderControl
              specId="pat.grain"
              label="Grain Direction"
              value={spec.grain}
              min={0}
              max={355}
              step={5}
              unit="°"
              onChange={v => updateRegion(currentRegion.id, { pattern: { ...spec, grain: v } })}
            />

            <div className="pt-1 border-t border-[#343940]">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] text-[#a4adb8]">Notches ({(currentRegion.notches || []).length})</span>
                <button
                  onClick={addNotch}
                  className="px-2 py-0.5 bg-[#25292f] border border-[#343940] rounded text-[10px] hover:border-[#83ded0]"
                >
                  ＋ Add Notch
                </button>
              </div>
              <div className="space-y-1 max-h-24 overflow-y-auto">
                {(currentRegion.notches || []).map(n => (
                  <div key={n.id} className="flex items-center justify-between bg-[#121518] px-2 py-1 rounded text-[10px] font-mono">
                    <span>
                      {n.id} · Edge #{n.edgeIndex + 1} ({Math.round(n.t * 100)}%)
                    </span>
                    <button onClick={() => removeNotch(n.id)} className="text-[#e9ba80] hover:underline">
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div className="text-[11px] text-[#a4adb8]">Select a region to edit piece metadata.</div>
        )}
      </div>

      {/* Body Measurement Table */}
      <div className="p-3 bg-[#15181c] border border-[#343940] rounded space-y-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.6px] m-0">Body Measurements (mm)</h2>
        <div className="space-y-1.5 max-h-40 overflow-y-auto">
          {patternSettings.measurements.map(m => (
            <div key={m.id} className="flex items-center gap-2 text-[11px]">
              <span className="flex-1 text-[#a4adb8] truncate">{m.label}</span>
              <input
                type="number"
                value={m.valueMm}
                onChange={e => updateMeasurement(m.id, Number(e.target.value))}
                className="w-20 bg-[#121518] border border-[#343940] rounded px-1.5 py-0.5 font-mono text-right"
              />
            </div>
          ))}
        </div>

        <div className="pt-2 border-t border-[#343940] space-y-1">
          <ToggleControl
            label="Show Grain Lines"
            checked={patternSettings.showGrainLines}
            onChange={v => setPatternSettings({ showGrainLines: v })}
          />
          <ToggleControl
            label="Show Seam Allowance"
            checked={patternSettings.showSeamAllowance}
            onChange={v => setPatternSettings({ showSeamAllowance: v })}
          />
          <ToggleControl
            label="Show Notches"
            checked={patternSettings.showNotches}
            onChange={v => setPatternSettings({ showNotches: v })}
          />
        </div>

        <div className="pt-2 border-t border-[#343940]">
          <ExternalEngineButton specId="pat.freesewingDraft" label="Generate Parametric Draft (FreeSewing)" />
        </div>
      </div>
    </div>
  );
}
