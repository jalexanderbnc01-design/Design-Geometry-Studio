import React from 'react';
import { useProject } from '../store/ProjectContext';
import { SelectControl, SliderControl, ToggleControl, ExternalEngineButton } from '../components/EngineeringControl';

export function Studio3DInspector() {
  const { regions, studio3DSettings, setStudio3DSettings, setViewportMode, activeViewportIndex, notify } = useProject();

  const selectedId = studio3DSettings.selectedPanelIds[0] || regions[0]?.id || null;
  const selectedRegion = regions.find(r => r.id === selectedId) || null;
  const offset = selectedId
    ? studio3DSettings.panelOffsets[selectedId] || { x: 0, y: 0, z: 0, rotY: 0, scale: 1 }
    : { x: 0, y: 0, z: 0, rotY: 0, scale: 1 };

  const updateOffset = (fields: Partial<typeof offset>) => {
    if (!selectedId) return;
    setStudio3DSettings({
      panelOffsets: {
        ...studio3DSettings.panelOffsets,
        [selectedId]: { ...offset, ...fields }
      }
    });
  };

  const totalVertices = regions.reduce((s, r) => s + r.outer.length, 0);

  return (
    <div className="p-3.5 space-y-3.5">
      {/* Transform & Gizmos */}
      <div className="p-3 bg-[#15181c] border border-[#343940] rounded space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.6px] m-0">3D Viewport &amp; Gizmos</h2>
          <button
            onClick={() => {
              setViewportMode(activeViewportIndex, 'spatial-3d');
              setStudio3DSettings({ yaw: -18, pitch: 20, explode: 8, cameraPreset: 'free', panelOffsets: {} });
              notify('3D viewport reset');
            }}
            className="text-[10px] font-mono text-[#83ded0] hover:underline"
          >
            Reset View
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1">
          {(['translate', 'rotate', 'scale'] as const).map(tm => (
            <button
              key={tm}
              onClick={() => setStudio3DSettings({ transformMode: tm })}
              className={`py-1 rounded text-[10px] font-mono uppercase border ${
                studio3DSettings.transformMode === tm
                  ? 'bg-[#20312f] border-[#83ded0] text-[#83ded0]'
                  : 'bg-[#121518] border-[#343940] text-[#a4adb8]'
              }`}
            >
              {tm}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-4 gap-1">
          {(['solid', 'wireframe', 'material', 'uv'] as const).map(sm => (
            <button
              key={sm}
              onClick={() => setStudio3DSettings({ shadingMode: sm })}
              className={`py-1 rounded text-[10px] font-mono uppercase border ${
                studio3DSettings.shadingMode === sm
                  ? 'bg-[#20312f] border-[#b3db83] text-[#b3db83]'
                  : 'bg-[#121518] border-[#343940] text-[#a4adb8]'
              }`}
            >
              {sm}
            </button>
          ))}
        </div>

        <ToggleControl
          label="Display Transform Gizmos"
          checked={studio3DSettings.showGizmos}
          onChange={v => setStudio3DSettings({ showGizmos: v })}
        />

        <SliderControl
          label="Orbit Yaw"
          value={studio3DSettings.yaw}
          min={-180}
          max={180}
          unit="°"
          onChange={v => setStudio3DSettings({ yaw: v, cameraPreset: 'free' })}
        />
        <SliderControl
          label="Orbit Pitch"
          value={studio3DSettings.pitch}
          min={-85}
          max={85}
          unit="°"
          onChange={v => setStudio3DSettings({ pitch: v, cameraPreset: 'free' })}
        />
        <SliderControl
          label="Exploded Separation"
          value={studio3DSettings.explode}
          min={0}
          max={45}
          unit="%"
          onChange={v => setStudio3DSettings({ explode: v })}
        />
      </div>

      {/* Selected Panel 3D Transform */}
      <div className="p-3 bg-[#15181c] border border-[#343940] rounded space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.6px] m-0">Object Transform</h2>
          <select
            value={selectedId || ''}
            onChange={e => setStudio3DSettings({ selectedPanelIds: [e.target.value] })}
            className="bg-[#121518] border border-[#343940] rounded px-1.5 py-0.5 text-[10px] font-mono text-[#83ded0]"
          >
            {regions.map(r => (
              <option key={r.id} value={r.id}>
                {r.id} · {r.name}
              </option>
            ))}
          </select>
        </div>

        {selectedRegion && (
          <div className="grid grid-cols-2 gap-2">
            <SliderControl
              label="Offset X"
              value={offset.x}
              min={-1}
              max={1}
              step={0.05}
              onChange={v => updateOffset({ x: v })}
            />
            <SliderControl
              label="Offset Y"
              value={offset.y}
              min={-1}
              max={1}
              step={0.05}
              onChange={v => updateOffset({ y: v })}
            />
            <SliderControl
              label="Depth Z"
              value={offset.z}
              min={-1}
              max={1}
              step={0.05}
              onChange={v => updateOffset({ z: v })}
            />
            <SliderControl
              label="Panel Scale"
              value={offset.scale}
              min={0.5}
              max={1.6}
              step={0.05}
              onChange={v => updateOffset({ scale: v })}
            />
          </div>
        )}
      </div>

      {/* Lighting & Material */}
      <div className="p-3 bg-[#15181c] border border-[#343940] rounded space-y-2.5">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.6px] m-0">Lighting &amp; Material</h2>
        <SliderControl
          label="Key Light Intensity"
          value={studio3DSettings.lightIntensity}
          min={10}
          max={150}
          unit="%"
          onChange={v => setStudio3DSettings({ lightIntensity: v })}
        />
        <SliderControl
          label="Light Azimuth"
          value={studio3DSettings.lightAzimuth}
          min={-180}
          max={180}
          unit="°"
          onChange={v => setStudio3DSettings({ lightAzimuth: v })}
        />
        <SliderControl
          label="Ambient Fill"
          value={studio3DSettings.ambientStrength}
          min={0}
          max={100}
          unit="%"
          onChange={v => setStudio3DSettings({ ambientStrength: v })}
        />

        <div className="grid grid-cols-2 gap-2 items-end">
          <SelectControl
            label="Texture Assignment"
            value={studio3DSettings.textureSource}
            options={[
              { label: 'Solid Color', value: 'none' },
              { label: 'Artwork Layer', value: 'artwork' },
              { label: 'Source Template', value: 'template' }
            ]}
            onChange={v => setStudio3DSettings({ textureSource: v as 'none' | 'artwork' | 'template' })}
          />
          <div>
            <label className="block text-[10px] text-[#a4adb8] mb-1">Base Color</label>
            <input
              type="color"
              value={studio3DSettings.baseColor}
              onChange={e => setStudio3DSettings({ baseColor: e.target.value })}
              className="w-full h-7 bg-[#121518] border border-[#343940] rounded"
            />
          </div>
        </div>
      </div>

      {/* Mesh & UV Inspection */}
      <div className="p-3 bg-[#15181c] border border-[#343940] rounded space-y-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.6px] m-0">Mesh &amp; UV Inspection</h2>
        <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
          <div className="p-2 bg-[#121518] border border-[#343940] rounded">
            <strong className="block text-[#e7e9ed]">{regions.length} Islands</strong>
            <span className="text-[10px] text-[#a4adb8]">Planar UV charts</span>
          </div>
          <div className="p-2 bg-[#121518] border border-[#343940] rounded">
            <strong className="block text-[#e7e9ed]">{totalVertices} Verts</strong>
            <span className="text-[10px] text-[#a4adb8]">Boundary nodes</span>
          </div>
        </div>
        <button
          onClick={() => setViewportMode(activeViewportIndex, 'uv')}
          className="w-full py-1.5 bg-[#25292f] border border-[#343940] rounded hover:border-[#83ded0] text-[11px]"
        >
          Switch Viewport to UV Atlas Grid
        </button>
        <div className="pt-2 border-t border-[#343940]">
          <ExternalEngineButton specId="3d.xatlasUnwrap" label="Auto-Pack Mesh UVs (xatlas)" />
        </div>
      </div>
    </div>
  );
}
