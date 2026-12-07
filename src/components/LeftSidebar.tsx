import React, { useRef } from 'react';
import { useProject } from '../store/ProjectContext';
import { SurfaceId } from '../types/dgs';
import { SliderControl } from './EngineeringControl';

export function LeftSidebar() {
  const {
    projectName,
    setProjectName,
    surface,
    setSurface,
    surfacesMap,
    source,
    filename,
    svgSource,
    width,
    height,
    regions,
    selectedRegionId,
    setSelectedRegionId,
    addRegion,
    setSourceData,
    runTemplateProcessing,
    extractSvgRegions,
    showImage,
    setShowImage,
    showOuter,
    setShowOuter,
    showInner,
    setShowInner,
    showPoints,
    setShowPoints,
    showGrid,
    setShowGrid,
    showLabels,
    setShowLabels,
    showArt,
    setShowArt,
    overlayOpacity,
    setOverlayOpacity,
    engines,
    setEngineModalOpen,
    lastAutosavedAt
  } = useProject();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleTemplateUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.name.toLowerCase().endsWith('.svg') || file.type === 'image/svg+xml') {
      const textReader = new FileReader();
      textReader.onload = () => {
        const svgText = String(textReader.result || '');
        const blobUrl = URL.createObjectURL(new Blob([svgText], { type: 'image/svg+xml' }));
        const img = new Image();
        img.onload = () => {
          setSourceData(blobUrl, file.name, img.naturalWidth || 1024, img.naturalHeight || 1024, svgText);
        };
        img.src = blobUrl;
      };
      textReader.readAsText(file);
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          setSourceData(reader.result as string, file.name, img.naturalWidth, img.naturalHeight, '');
        };
        img.src = reader.result as string;
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  return (
    <aside className="bg-[#1b1e23] border-r border-[#343940] overflow-y-auto max-h-[calc(100vh-146px)] text-xs">
      {/* Project Hierarchy */}
      <div className="p-3.5 border-b border-[#343940]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-mono tracking-[1.4px] text-[#83ded0]">PROJECT HIERARCHY</span>
          {lastAutosavedAt && <span className="text-[9px] font-mono text-[#a4adb8]">AUTO {lastAutosavedAt}</span>}
        </div>
        <label className="block text-[11px] text-[#a4adb8] mb-1">Project name</label>
        <input
          data-testid="input-project-name"
          aria-label="Project name"
          value={projectName}
          onChange={e => setProjectName(e.target.value)}
          className="w-full bg-[#121518] border border-[#343940] rounded px-2.5 py-1.5 text-xs text-[#e7e9ed] outline-none focus:border-[#83ded0]"
        />
        <div className="mt-2.5">
          <div className="text-[11px] text-[#a4adb8] mb-1">Product surfaces</div>
          <div className="grid grid-cols-5 gap-1">
            {(['Front', 'Back', 'Left', 'Right', 'Other'] as SurfaceId[]).map(s => {
              const active = surface === s;
              const hasSaved = Boolean(surfacesMap[s]);
              return (
                <button
                  key={s}
                  data-testid={`surface-btn-${s}`}
                  aria-label={`Select ${s} surface`}
                  onClick={() => setSurface(s)}
                  className={`py-1 rounded text-[10px] font-mono border transition-colors ${
                    active
                      ? 'bg-[#20312f] border-[#83ded0] text-[#83ded0]'
                      : hasSaved
                      ? 'bg-[#15181c] border-[#47726c] text-[#e7e9ed]'
                      : 'bg-[#14171b] border-[#343940] text-[#a4adb8] hover:border-[#83ded0]'
                  }`}
                >
                  {s.slice(0, 1)}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Source Template */}
      <div className="p-3.5 border-b border-[#343940]">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.6px] mb-2.5">Source template</h2>
        <div className="flex items-center gap-2.5 overflow-hidden bg-[#121518] p-2 rounded border border-[#343940] mb-2.5">
          <img src={source} alt="Template thumbnail" className="w-[40px] h-[44px] object-contain bg-[#eee] rounded shrink-0" />
          <div className="min-w-0">
            <div className="font-mono truncate text-[11px] text-[#e7e9ed]">{filename}</div>
            <div className="text-[10px] text-[#a4adb8]">
              {width} × {height} px
            </div>
            <div className="text-[10px] text-[#83ded0] font-mono">{svgSource ? 'SVG vector' : 'Raster template'}</div>
          </div>
        </div>
        <input ref={fileInputRef} type="file" accept="image/*,.svg" onChange={handleTemplateUpload} hidden />
        <button
          data-testid="btn-import-template"
          aria-label="Import template or SVG file"
          onClick={() => fileInputRef.current?.click()}
          className="w-full py-1.5 bg-[#25292f] border border-[#343940] rounded hover:border-[#83ded0] mb-1.5 text-[11px]"
        >
          ＋ Import template / SVG
        </button>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            data-testid="btn-detect-regions"
            aria-label="Detect template regions"
            onClick={() => runTemplateProcessing(true)}
            className="py-1.5 bg-[#25292f] border border-[#343940] rounded hover:border-[#83ded0] text-[11px]"
            title="Run native Canvas 2D threshold & connected component detection"
          >
            ⌁ Detect regions
          </button>
          <button
            data-testid="btn-read-svg"
            aria-label="Read SVG paths"
            onClick={extractSvgRegions}
            disabled={!svgSource}
            className="py-1.5 bg-[#25292f] border border-[#343940] rounded hover:border-[#83ded0] disabled:opacity-40 text-[11px]"
          >
            Read SVG paths
          </button>
        </div>
      </div>

      {/* Design Regions */}
      <div className="p-3.5 border-b border-[#343940]">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.6px] m-0">Design regions</h2>
          <span className="text-[10px] font-mono text-[#a4adb8]">{regions.length} TOTAL</span>
        </div>
        <div className="space-y-1 max-h-[200px] overflow-y-auto">
          {regions.map(r => {
            const isSel = r.id === selectedRegionId;
            return (
              <div
                key={r.id}
                data-testid={`region-item-${r.id}`}
                aria-label={`Select region ${r.id} ${r.name}`}
                onClick={() => setSelectedRegionId(r.id)}
                className={`flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer border ${
                  isSel ? 'border-[#527870] bg-[#233632]' : 'border-transparent hover:bg-[#252a2f]'
                }`}
              >
                <span className="font-mono text-[10px] text-[#83ded0]">{r.id}</span>
                <span className="flex-1 text-[11px] font-medium truncate">{r.name}</span>
                <span className="text-[9px] font-mono text-[#a4adb8]">{r.outer.length}p</span>
                <span className={`w-2 h-2 rounded-full ${r.verified ? 'bg-[#b3db83]' : 'bg-[#e9ba80]'}`} />
              </div>
            );
          })}
        </div>
        <button
          data-testid="btn-add-region"
          aria-label="Add manual region"
          onClick={() => addRegion()}
          className="w-full mt-2.5 py-1.5 bg-[#25292f] border border-[#343940] rounded hover:border-[#83ded0] text-[11px]"
        >
          ＋ Add manual region
        </button>
      </div>

      {/* Overlay Layers */}
      <div className="p-3.5 border-b border-[#343940] space-y-1.5">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.6px] mb-2">Layer visibility</h2>
        <label className="flex items-center gap-2 cursor-pointer text-[11px]">
          <input data-testid="toggle-show-image" aria-label="Toggle source template visibility" type="checkbox" checked={showImage} onChange={e => setShowImage(e.target.checked)} className="accent-[#83ded0]" />
          <span>Source template</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer text-[11px]">
          <input data-testid="toggle-show-outer" aria-label="Toggle outer contour visibility" type="checkbox" checked={showOuter} onChange={e => setShowOuter(e.target.checked)} className="accent-[#83ded0]" />
          <span className="w-3 h-0.5 bg-[#83ded0] inline-block" />
          <span>Outer contour</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer text-[11px]">
          <input data-testid="toggle-show-inner" aria-label="Toggle inner guide visibility" type="checkbox" checked={showInner} onChange={e => setShowInner(e.target.checked)} className="accent-[#83ded0]" />
          <span className="w-3 h-0.5 bg-[#b3db83] inline-block" />
          <span>Inner guide</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer text-[11px]">
          <input data-testid="toggle-show-points" aria-label="Toggle vertices visibility" type="checkbox" checked={showPoints} onChange={e => setShowPoints(e.target.checked)} className="accent-[#83ded0]" />
          <span className="w-3 h-0.5 bg-[#bf98f2] inline-block" />
          <span>Vertices</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer text-[11px]">
          <input data-testid="toggle-show-grid" aria-label="Toggle coordinate grid" type="checkbox" checked={showGrid} onChange={e => setShowGrid(e.target.checked)} className="accent-[#83ded0]" />
          <span>Coordinate grid</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer text-[11px]">
          <input data-testid="toggle-show-labels" aria-label="Toggle region labels" type="checkbox" checked={showLabels} onChange={e => setShowLabels(e.target.checked)} className="accent-[#83ded0]" />
          <span>Region labels</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer text-[11px]">
          <input data-testid="toggle-show-art" aria-label="Toggle artwork preview layer" type="checkbox" checked={showArt} onChange={e => setShowArt(e.target.checked)} className="accent-[#83ded0]" />
          <span>Artwork preview</span>
        </label>

        <div className="pt-2">
          <SliderControl label="Overlay Opacity" value={overlayOpacity} min={10} max={100} step={5} unit="%" onChange={setOverlayOpacity} />
        </div>
      </div>

      {/* Engine Status Summary */}
      <div className="p-3.5">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.6px] text-[#a4adb8]">Engine status</span>
          <button
            onClick={() => setEngineModalOpen(true)}
            className="text-[10px] font-mono text-[#83ded0] hover:underline"
          >
            Manage ({engines.length})
          </button>
        </div>
        <div className="space-y-1">
          {engines.slice(0, 6).map(eng => (
            <div key={eng.id} className="flex items-center justify-between text-[10px] px-2 py-1 bg-[#14171b] border border-[#343940] rounded">
              <span className="text-[#e7e9ed] truncate">{eng.name}</span>
              <span className={`font-mono ${eng.status === 'Native' ? 'text-[#b3db83]' : 'text-[#e9ba80]'}`}>{eng.status}</span>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
