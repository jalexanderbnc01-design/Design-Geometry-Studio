import React from 'react';
import { useProject } from '../store/ProjectContext';
import { SelectControl } from '../components/EngineeringControl';
import { downloadText, exportSlateGarmentPackage } from '../services/exportService';
import { validateRegionGeometry } from '../utilities/geometryMath';

export function BlenderInspector() {
  const {
    projectName,
    surface,
    width,
    height,
    source,
    regions,
    seams,
    artworkLayers,
    patternSettings,
    simulationSettings,
    productionSettings,
    setProductionSettings,
    aiSettings,
    setEngineModalOpen,
    notify
  } = useProject();

  const validRegions = regions.filter(r => validateRegionGeometry(r).valid).length;
  const verifiedRegions = regions.filter(r => r.verified).length;

  const handleExportPackage = async () => {
    await exportSlateGarmentPackage({
      projectName,
      surface,
      width,
      height,
      source,
      regions,
      seams,
      artworkLayers,
      patternSettings,
      simulationSettings,
      productionSettings,
      aiSettings
    });
    notify('Exported .slategarment ZIP interchange archive');
  };

  const handleDownloadManifest = () => {
    const manifest = {
      format: 'slategarment',
      specVersion: '1.0.0',
      projectName,
      surface,
      transferMode: productionSettings.transferMode,
      regionsCount: regions.length,
      seamsCount: seams.length,
      artworkLayers: artworkLayers.length,
      simulationSettings
    };
    downloadText(JSON.stringify(manifest, null, 2), 'slategarment_manifest.json', 'application/json');
    notify('Downloaded manifest JSON');
  };

  return (
    <div className="p-3.5 space-y-3.5">
      <div className="p-3 bg-[#15181c] border border-[#343940] rounded space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.6px] m-0">.slategarment Package</h2>
          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded border border-[#3c625b] text-[#83ded0]">
            ZIP STORE
          </span>
        </div>

        <SelectControl
          label="Interchange Transfer Mode"
          value={productionSettings.transferMode}
          options={[
            { label: 'Artwork Transfer (Textures + Masks + UVs)', value: 'artwork' },
            { label: 'Garment Construction (Patterns + Seams + Physics)', value: 'construction' }
          ]}
          onChange={v => setProductionSettings({ transferMode: v as 'artwork' | 'construction' })}
        />

        <div className="space-y-1.5 pt-1 text-[11px]">
          <div className="flex justify-between px-2 py-1 bg-[#121518] rounded border border-[#343940]">
            <span className="text-[#a4adb8]">Valid Topology Panels</span>
            <span className="font-mono text-[#b3db83]">
              {validRegions}/{regions.length}
            </span>
          </div>
          <div className="flex justify-between px-2 py-1 bg-[#121518] rounded border border-[#343940]">
            <span className="text-[#a4adb8]">Verified Geometry</span>
            <span className={`font-mono ${verifiedRegions === regions.length ? 'text-[#b3db83]' : 'text-[#e9ba80]'}`}>
              {verifiedRegions}/{regions.length}
            </span>
          </div>
          <div className="flex justify-between px-2 py-1 bg-[#121518] rounded border border-[#343940]">
            <span className="text-[#a4adb8]">Seam Pairings</span>
            <span className="font-mono text-[#83ded0]">{seams.length} edges</span>
          </div>
          <div className="flex justify-between px-2 py-1 bg-[#121518] rounded border border-[#343940]">
            <span className="text-[#a4adb8]">Clipped Artwork</span>
            <span className="font-mono text-[#83ded0]">{artworkLayers.filter(l => l.visible).length} layers</span>
          </div>
        </div>

        <button
          onClick={handleExportPackage}
          className="w-full py-2 bg-[#83ded0] text-[#10211e] font-bold rounded text-[11px]"
        >
          ↓ Export .slategarment Archive
        </button>
        <button
          onClick={handleDownloadManifest}
          className="w-full py-1.5 bg-[#25292f] border border-[#343940] rounded hover:border-[#83ded0] text-[11px]"
        >
          ↓ Inspect manifest.json
        </button>
      </div>

      <div className="p-3 bg-[#29251f] border border-[#62533d] rounded space-y-2 text-[11px]">
        <div className="font-semibold text-[#e9ba80]">Blender Add-on Bridge: Not configured</div>
        <p className="text-[#d7bc97] m-0 leading-relaxed">
          Live socket sync to Blender 4.x requires installing the local Blender Python importer add-on. Export the self-contained{' '}
          <code className="text-[#83ded0]">.slategarment</code> archive natively above.
        </p>
        <button
          onClick={() => setEngineModalOpen(true)}
          className="w-full py-1.5 bg-[#1b1e23] border border-[#62533d] rounded text-[#e9ba80] hover:border-[#83ded0]"
        >
          Configure Bridge Endpoint
        </button>
      </div>
    </div>
  );
}
