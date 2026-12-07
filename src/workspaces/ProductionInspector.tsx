import React from 'react';
import { useProject } from '../store/ProjectContext';
import { SelectControl, SliderControl, ToggleControl } from '../components/EngineeringControl';
import {
  buildBoundarySvgString,
  downloadText,
  exportCanvasAsPng,
  exportSlateGarmentPackage,
  renderMaskCanvas,
  renderMaskedArtworkCanvas
} from '../services/exportService';
import { validateRegionGeometry } from '../utilities/geometryMath';

export function ProductionInspector() {
  const {
    projectName,
    surface,
    width,
    height,
    source,
    regions,
    selectedRegionId,
    seams,
    artworkLayers,
    physicalW,
    physicalH,
    updatePhysical,
    patternSettings,
    simulationSettings,
    productionSettings,
    setProductionSettings,
    aiSettings,
    exportProjectJson,
    notify
  } = useProject();

  const effDpiX = physicalW > 0 ? Math.round(width / (physicalW / 25.4)) : 0;
  const effDpiY = physicalH > 0 ? Math.round(height / (physicalH / 25.4)) : 0;
  const reqPxW = physicalW > 0 ? Math.round((physicalW / 25.4) * productionSettings.targetDpi) : width;
  const reqPxH = physicalH > 0 ? Math.round((physicalH / 25.4) * productionSettings.targetDpi) : height;

  const regionValidations = regions.map(r => ({
    id: r.id,
    name: r.name,
    verified: r.verified,
    ...validateRegionGeometry(r)
  }));
  const allValid = regionValidations.length > 0 && regionValidations.every(v => v.valid);

  const handleExportSvg = () => {
    const svg = buildBoundarySvgString(regions, width, height);
    downloadText(svg, `${projectName.replace(/[^a-z0-9_-]+/gi, '_')}_boundaries.svg`, 'image/svg+xml');
    notify('Exported SVG boundary map');
  };

  const handleExportMask = async (onlySelected: boolean) => {
    const c = await renderMaskCanvas(regions, width, height, onlySelected ? selectedRegionId : null);
    await exportCanvasAsPng(c, onlySelected && selectedRegionId ? `mask_${selectedRegionId}.png` : 'mask_all_regions.png');
    notify(onlySelected ? `Exported PNG mask for ${selectedRegionId}` : 'Exported PNG mask for all regions');
  };

  const handleExportArtwork = async () => {
    if (!artworkLayers.some(l => l.visible)) {
      notify('Load at least one visible artwork layer first');
      return;
    }
    const c = await renderMaskedArtworkCanvas(regions, artworkLayers, width, height);
    await exportCanvasAsPng(c, `${projectName.replace(/[^a-z0-9_-]+/gi, '_')}_masked_artwork.png`);
    notify('Exported high-resolution masked artwork PNG');
  };

  const handleRunFormatExport = async () => {
    if (productionSettings.exportFormat === 'SVG') handleExportSvg();
    else if (productionSettings.exportFormat === 'PNG') await handleExportArtwork();
    else if (productionSettings.exportFormat === 'JSON') exportProjectJson();
    else {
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
      notify('Exported .slategarment archive');
    }
  };

  return (
    <div className="p-3.5 space-y-3.5">
      {/* Print & DPI Calculator */}
      <div className="p-3 bg-[#15181c] border border-[#343940] rounded space-y-2.5">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.6px] m-0">Print Resolution &amp; Guides</h2>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] text-[#a4adb8] mb-0.5">Width (mm)</label>
            <input
              type="number"
              value={physicalW || ''}
              onChange={e => updatePhysical(Number(e.target.value), physicalH)}
              className="w-full bg-[#121518] border border-[#343940] rounded px-2 py-1 font-mono text-xs"
            />
          </div>
          <div>
            <label className="block text-[10px] text-[#a4adb8] mb-0.5">Height (mm)</label>
            <input
              type="number"
              value={physicalH || ''}
              onChange={e => updatePhysical(physicalW, Number(e.target.value))}
              className="w-full bg-[#121518] border border-[#343940] rounded px-2 py-1 font-mono text-xs"
            />
          </div>
        </div>

        <SliderControl
          label="Target Print DPI"
          value={productionSettings.targetDpi}
          min={72}
          max={600}
          step={12}
          unit=" dpi"
          onChange={v => setProductionSettings({ targetDpi: v })}
        />

        <div className="grid grid-cols-2 gap-2">
          <SliderControl
            label="Bleed"
            value={productionSettings.bleedMm}
            min={0}
            max={25}
            unit=" mm"
            onChange={v => setProductionSettings({ bleedMm: v })}
          />
          <SliderControl
            label="Safe Area"
            value={productionSettings.safeAreaMm}
            min={0}
            max={40}
            unit=" mm"
            onChange={v => setProductionSettings({ safeAreaMm: v })}
          />
        </div>

        <ToggleControl
          label="Show Bleed & Safe Overlay"
          checked={productionSettings.showPrintGuides}
          onChange={v => setProductionSettings({ showPrintGuides: v })}
        />

        <div className="p-2 bg-[#121518] border border-[#343940] rounded font-mono text-[10px] space-y-1">
          <div className="flex justify-between">
            <span className="text-[#a4adb8]">Source Effective DPI:</span>
            <span className={effDpiX >= 150 ? 'text-[#b3db83]' : 'text-[#e9ba80]'}>
              {effDpiX || '—'} × {effDpiY || '—'} DPI
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#a4adb8]">Target Output Px:</span>
            <span className="text-[#83ded0]">
              {reqPxW} × {reqPxH} px
            </span>
          </div>
        </div>
      </div>

      {/* Validation Checklist */}
      <div className="p-3 bg-[#15181c] border border-[#343940] rounded space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.6px] m-0">Production Readiness</h2>
          <span
            className={`font-mono text-[10px] px-1.5 py-0.5 rounded border ${
              allValid ? 'border-[#3c625b] text-[#b3db83]' : 'border-[#62533d] text-[#e9ba80]'
            }`}
          >
            {allValid ? 'VALID' : 'CHECK'}
          </span>
        </div>
        <div className="space-y-1 max-h-28 overflow-y-auto text-[10px]">
          {regionValidations.map(v => (
            <div key={v.id} className="flex items-center justify-between py-0.5 border-b border-[#343940]/60">
              <span className="text-[#e7e9ed] truncate">
                {v.id} · {v.name}
              </span>
              <span className={v.valid ? 'text-[#b3db83]' : 'text-[#e9ba80]'}>
                {v.valid ? (v.verified ? 'Verified' : 'Valid') : 'Invalid'}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Export Suite */}
      <div className="p-3 bg-[#15181c] border border-[#343940] rounded space-y-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.6px] m-0">Manufacturing Exports</h2>
        <div className="grid grid-cols-2 gap-2">
          <SelectControl
            label="Color Profile"
            value={productionSettings.colorProfile}
            options={[
              { label: 'sRGB IEC61966', value: 'sRGB' },
              { label: 'Adobe RGB (1998)', value: 'AdobeRGB' },
              { label: 'CMYK ISO Coated', value: 'CMYK-ISO' }
            ]}
            onChange={v => setProductionSettings({ colorProfile: v as 'sRGB' | 'AdobeRGB' | 'CMYK-ISO' })}
          />
          <SelectControl
            label="Primary Format"
            value={productionSettings.exportFormat}
            options={[
              { label: 'PNG Artwork', value: 'PNG' },
              { label: 'SVG Vectors', value: 'SVG' },
              { label: 'JSON Project', value: 'JSON' },
              { label: '.slategarment', value: 'SLATEGARMENT' }
            ]}
            onChange={v => setProductionSettings({ exportFormat: v as 'SVG' | 'PNG' | 'JSON' | 'SLATEGARMENT' })}
          />
        </div>

        <button
          data-testid="btn-export-primary"
          aria-label="Run primary manufacturing export"
          onClick={handleRunFormatExport}
          className="w-full py-2 bg-[#83ded0] text-[#10211e] font-bold rounded text-[11px]"
        >
          ↓ Export {productionSettings.exportFormat}
        </button>

        <div className="grid grid-cols-2 gap-1.5 pt-1">
          <button
            data-testid="btn-export-svg"
            aria-label="Export SVG boundary map"
            onClick={handleExportSvg}
            className="py-1.5 bg-[#25292f] border border-[#343940] rounded hover:border-[#83ded0] text-[10px]"
          >
            SVG Map
          </button>
          <button
            data-testid="btn-export-mask-all"
            aria-label="Export PNG mask all regions"
            onClick={() => handleExportMask(false)}
            className="py-1.5 bg-[#25292f] border border-[#343940] rounded hover:border-[#83ded0] text-[10px]"
          >
            PNG Mask (All)
          </button>
          <button
            data-testid="btn-export-mask-sel"
            aria-label="Export PNG mask selected region"
            onClick={() => handleExportMask(true)}
            disabled={!selectedRegionId}
            className="py-1.5 bg-[#25292f] border border-[#343940] rounded hover:border-[#83ded0] disabled:opacity-40 text-[10px]"
          >
            PNG Mask (Sel)
          </button>
          <button
            data-testid="btn-export-artwork-prod"
            aria-label="Export Clipped Art PNG"
            onClick={handleExportArtwork}
            className="py-1.5 bg-[#25292f] border border-[#343940] rounded hover:border-[#83ded0] text-[10px]"
          >
            Clipped Art PNG
          </button>
        </div>
      </div>
    </div>
  );
}
