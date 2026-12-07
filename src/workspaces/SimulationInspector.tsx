import React from 'react';
import { useProject } from '../store/ProjectContext';
import { SelectControl, SliderControl, ToggleControl, ExternalEngineButton } from '../components/EngineeringControl';
import { downloadText } from '../services/exportService';

const PRESETS = {
  'cotton-twill': { massGsm: 245, tensionStiffness: 0.82, bendingStiffness: 0.08, damping: 0.12, friction: 0.35 },
  'heavy-denim': { massGsm: 410, tensionStiffness: 0.94, bendingStiffness: 0.24, damping: 0.18, friction: 0.52 },
  'silk-charmeuse': { massGsm: 95, tensionStiffness: 0.65, bendingStiffness: 0.02, damping: 0.08, friction: 0.18 },
  'technical-nylon': { massGsm: 155, tensionStiffness: 0.88, bendingStiffness: 0.05, damping: 0.1, friction: 0.25 }
};

export function SimulationInspector() {
  const { simulationSettings, setSimulationSettings, notify } = useProject();

  const applyPreset = (preset: keyof typeof PRESETS) => {
    setSimulationSettings({ fabricPreset: preset, ...PRESETS[preset] });
    notify(`Applied ${preset} physical properties`);
  };

  return (
    <div className="p-3.5 space-y-3.5">
      <div className="p-3 bg-[#15181c] border border-[#343940] rounded space-y-2.5">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.6px] m-0">Fabric Physical Parameters</h2>

        <SelectControl
          label="Textile Preset"
          value={simulationSettings.fabricPreset}
          options={[
            { label: 'Cotton Twill (245 GSM)', value: 'cotton-twill' },
            { label: 'Heavy Denim (410 GSM)', value: 'heavy-denim' },
            { label: 'Silk Charmeuse (95 GSM)', value: 'silk-charmeuse' },
            { label: 'Technical Nylon (155 GSM)', value: 'technical-nylon' }
          ]}
          onChange={v => applyPreset(v as keyof typeof PRESETS)}
        />

        <SliderControl
          label="Fabric Mass"
          value={simulationSettings.massGsm}
          min={40}
          max={600}
          step={5}
          unit=" gsm"
          onChange={v => setSimulationSettings({ massGsm: v })}
        />
        <SliderControl
          label="Tension Stiffness"
          value={simulationSettings.tensionStiffness}
          min={0.1}
          max={1}
          step={0.02}
          onChange={v => setSimulationSettings({ tensionStiffness: v })}
        />
        <SliderControl
          label="Compression Stiffness"
          value={simulationSettings.compressionStiffness}
          min={0.1}
          max={1}
          step={0.02}
          onChange={v => setSimulationSettings({ compressionStiffness: v })}
        />
        <SliderControl
          label="Shear Stiffness"
          value={simulationSettings.shearStiffness}
          min={0.05}
          max={1}
          step={0.02}
          onChange={v => setSimulationSettings({ shearStiffness: v })}
        />
        <SliderControl
          label="Bending Stiffness"
          value={simulationSettings.bendingStiffness}
          min={0.01}
          max={0.5}
          step={0.01}
          onChange={v => setSimulationSettings({ bendingStiffness: v })}
        />
      </div>

      <div className="p-3 bg-[#15181c] border border-[#343940] rounded space-y-2.5">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.6px] m-0">Environment &amp; Collision</h2>
        <SliderControl
          label="Damping"
          value={simulationSettings.damping}
          min={0}
          max={0.5}
          step={0.01}
          onChange={v => setSimulationSettings({ damping: v })}
        />
        <SliderControl
          label="Surface Friction"
          value={simulationSettings.friction}
          min={0}
          max={1}
          step={0.02}
          onChange={v => setSimulationSettings({ friction: v })}
        />
        <SliderControl
          label="Gravity"
          value={simulationSettings.gravity}
          min={0}
          max={20}
          step={0.1}
          unit=" m/s²"
          onChange={v => setSimulationSettings({ gravity: v })}
        />
        <SliderControl
          label="Collision Distance"
          value={simulationSettings.collisionDistanceMm}
          min={0.5}
          max={15}
          step={0.5}
          unit=" mm"
          onChange={v => setSimulationSettings({ collisionDistanceMm: v })}
        />
        <ToggleControl
          label="Self-Collision Detection"
          checked={simulationSettings.selfCollision}
          onChange={v => setSimulationSettings({ selfCollision: v })}
        />
        <SelectControl
          label="Solver Substep Quality"
          value={simulationSettings.solverQuality}
          options={[
            { label: 'Draft (5 substeps)', value: 'draft' },
            { label: 'Standard (12 substeps)', value: 'standard' },
            { label: 'Production (24 substeps)', value: 'production' }
          ]}
          onChange={v => setSimulationSettings({ solverQuality: v as 'draft' | 'standard' | 'production' })}
        />
      </div>

      <div className="p-3 bg-[#15181c] border border-[#343940] rounded space-y-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.6px] m-0">Simulation Timeline &amp; Solver</h2>
        <SliderControl
          label="Keyframe Target"
          value={simulationSettings.currentFrame}
          min={0}
          max={simulationSettings.totalFrames}
          unit={` / ${simulationSettings.totalFrames}f`}
          onChange={v => setSimulationSettings({ currentFrame: v })}
        />
        <button
          onClick={() => {
            downloadText(JSON.stringify(simulationSettings, null, 2), 'cloth_physics_config.json', 'application/json');
            notify('Exported cloth physics configuration JSON');
          }}
          className="w-full py-1.5 bg-[#25292f] border border-[#343940] rounded hover:border-[#83ded0] text-[11px]"
        >
          ↓ Export Physics Profile JSON
        </button>

        <div className="pt-2 border-t border-[#343940]">
          <ExternalEngineButton specId="sim.playSolver" label="▶ Run Live Cloth Drape Solver" />
        </div>
      </div>
    </div>
  );
}
