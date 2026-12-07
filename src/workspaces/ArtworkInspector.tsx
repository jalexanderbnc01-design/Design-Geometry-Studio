import React, { useRef } from 'react';
import { Eye, EyeOff, ArrowUp, ArrowDown, Trash2 } from 'lucide-react';
import { useProject } from '../store/ProjectContext';
import { BlendModeType } from '../types/dgs';
import { SliderControl, SelectControl, ToggleControl } from '../components/EngineeringControl';
import {
  createProceduralSampleArtworkDataUrl,
  exportCanvasAsPng,
  renderMaskedArtworkCanvas
} from '../services/exportService';

export function ArtworkInspector() {
  const {
    width,
    height,
    regions,
    artworkLayers,
    selectedArtworkId,
    setSelectedArtworkId,
    addArtworkLayer,
    updateArtworkLayer,
    deleteArtworkLayer,
    reorderArtworkLayer,
    notify
  } = useProject();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const selectedLayer = artworkLayers.find(l => l.id === selectedArtworkId) || artworkLayers[0] || null;

  const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        addArtworkLayer({
          name: file.name.replace(/\.[^.]+$/, ''),
          type: 'image',
          groupName: 'Main Print',
          visible: true,
          locked: false,
          url: reader.result as string,
          filename: file.name,
          width: img.naturalWidth,
          height: img.naturalHeight,
          fit: 'contain',
          scale: 100,
          x: 0,
          y: 0,
          rotation: 0,
          opacity: 100,
          blendMode: 'source-over',
          clipToRegions: true,
          patternRepeat: 'none',
          brightness: 100,
          contrast: 100,
          saturation: 100,
          hue: 0
        });
        notify(`Added artwork layer: ${file.name}`);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleLoadProceduralSample = () => {
    const dataUrl = createProceduralSampleArtworkDataUrl();
    addArtworkLayer({
      name: 'Architectural Series 04',
      type: 'image',
      groupName: 'Main Print',
      visible: true,
      locked: false,
      url: dataUrl,
      filename: 'XELIME_Architectural_Sample.png',
      width: 900,
      height: 900,
      fit: 'cover',
      scale: 100,
      x: 0,
      y: 0,
      rotation: 0,
      opacity: 100,
      blendMode: 'source-over',
      clipToRegions: true,
      patternRepeat: 'none',
      brightness: 100,
      contrast: 100,
      saturation: 100,
      hue: 0
    });
    notify('Generated & loaded procedural local artwork sample');
  };

  const handleAddTextObject = () => {
    addArtworkLayer({
      name: 'Typography Callout',
      type: 'text',
      groupName: 'Overlays',
      visible: true,
      locked: false,
      url: '',
      filename: 'text-object',
      width: 400,
      height: 100,
      fit: 'contain',
      scale: 100,
      x: 0,
      y: 0,
      rotation: 0,
      opacity: 100,
      blendMode: 'source-over',
      clipToRegions: true,
      patternRepeat: 'none',
      brightness: 100,
      contrast: 100,
      saturation: 100,
      hue: 0,
      textContent: 'XELIME / 04',
      fontSize: 88,
      textColor: '#83ded0'
    });
    notify('Added vector typography layer');
  };

  const handleAddVectorShape = () => {
    addArtworkLayer({
      name: 'Geometric Frame',
      type: 'vector',
      groupName: 'Vectors',
      visible: true,
      locked: false,
      url: '',
      filename: 'vector-shape',
      width: 400,
      height: 400,
      fit: 'contain',
      scale: 100,
      x: 0,
      y: 0,
      rotation: 0,
      opacity: 90,
      blendMode: 'source-over',
      clipToRegions: true,
      patternRepeat: 'none',
      brightness: 100,
      contrast: 100,
      saturation: 100,
      hue: 0,
      shapeKind: 'rect',
      textColor: '#83ded0'
    });
    notify('Added geometric vector object');
  };

  const handleExportClipped = async () => {
    if (!artworkLayers.length) {
      notify('Load at least one artwork layer first');
      return;
    }
    const c = await renderMaskedArtworkCanvas(regions, artworkLayers, width, height);
    await exportCanvasAsPng(c, 'artwork_clipped.png');
    notify('Exported clipped artwork PNG');
  };

  return (
    <div className="p-3.5 space-y-3.5">
      {/* Layer Creation & Hierarchy */}
      <div className="p-3 bg-[#15181c] border border-[#343940] rounded space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.6px] m-0">Artwork Layers ({artworkLayers.length})</h2>
        </div>

        <input ref={fileInputRef} type="file" accept="image/*" onChange={handleUploadImage} hidden />
        <div className="grid grid-cols-2 gap-1.5">
          <button
            data-testid="btn-artwork-import"
            aria-label="Import artwork image"
            onClick={() => fileInputRef.current?.click()}
            className="py-1.5 bg-[#83ded0] text-[#10211e] font-bold rounded text-[11px]"
          >
            ＋ Import Image
          </button>
          <button
            data-testid="btn-artwork-sample"
            aria-label="Add procedural sample artwork"
            onClick={handleLoadProceduralSample}
            className="py-1.5 bg-[#25292f] border border-[#343940] rounded hover:border-[#83ded0] text-[11px]"
          >
            ◈ Sample Print
          </button>
          <button
            data-testid="btn-artwork-text"
            aria-label="Add vector typography layer"
            onClick={handleAddTextObject}
            className="py-1.5 bg-[#25292f] border border-[#343940] rounded hover:border-[#83ded0] text-[11px]"
          >
            T Add Text
          </button>
          <button
            data-testid="btn-artwork-vector"
            aria-label="Add geometric vector shape"
            onClick={handleAddVectorShape}
            className="py-1.5 bg-[#25292f] border border-[#343940] rounded hover:border-[#83ded0] text-[11px]"
          >
            □ Add Shape
          </button>
        </div>

        <div className="space-y-1 max-h-36 overflow-y-auto pt-1">
          {artworkLayers.length === 0 ? (
            <div className="text-[11px] text-[#a4adb8] py-2 text-center border border-dashed border-[#343940] rounded">
              No artwork layers. Import an image or generate a local sample.
            </div>
          ) : (
            artworkLayers.map(l => {
              const isSel = selectedLayer?.id === l.id;
              return (
                <div
                  key={l.id}
                  onClick={() => setSelectedArtworkId(l.id)}
                  className={`flex items-center gap-1.5 px-2 py-1.5 rounded border cursor-pointer text-[11px] ${
                    isSel ? 'bg-[#20312f] border-[#47726c]' : 'bg-[#121518] border-[#343940]'
                  }`}
                >
                  <button
                    onClick={e => {
                      e.stopPropagation();
                      updateArtworkLayer(l.id, { visible: !l.visible });
                    }}
                    className="text-[#a4adb8] hover:text-[#e7e9ed]"
                  >
                    {l.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="truncate font-medium text-[#e7e9ed]">{l.name}</div>
                    <div className="text-[9px] font-mono text-[#a4adb8]">
                      {l.groupName} · {l.type}
                    </div>
                  </div>
                  <button
                    onClick={e => {
                      e.stopPropagation();
                      reorderArtworkLayer(l.id, 'up');
                    }}
                    className="text-[#a4adb8] hover:text-[#83ded0]"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    onClick={e => {
                      e.stopPropagation();
                      reorderArtworkLayer(l.id, 'down');
                    }}
                    className="text-[#a4adb8] hover:text-[#83ded0]"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                  <button
                    onClick={e => {
                      e.stopPropagation();
                      deleteArtworkLayer(l.id);
                    }}
                    className="text-[#e9ba80]"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Transform, Blend, Alignment & Adjustments */}
      {selectedLayer && (
        <div className="p-3 bg-[#15181c] border border-[#343940] rounded space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.6px] m-0">Layer Transform &amp; Blend</h2>
            <button
              onClick={() => updateArtworkLayer(selectedLayer.id, { x: 0, y: 0, scale: 100, rotation: 0 })}
              className="text-[10px] font-mono text-[#83ded0] hover:underline"
            >
              Center / Reset
            </button>
          </div>

          {selectedLayer.type === 'text' && (
            <div className="grid grid-cols-2 gap-2">
              <input
                value={selectedLayer.textContent || ''}
                onChange={e => updateArtworkLayer(selectedLayer.id, { textContent: e.target.value })}
                placeholder="Text content"
                className="bg-[#121518] border border-[#343940] rounded px-2 py-1 text-xs"
              />
              <input
                type="color"
                value={selectedLayer.textColor || '#83ded0'}
                onChange={e => updateArtworkLayer(selectedLayer.id, { textColor: e.target.value })}
                className="w-full h-7 bg-[#121518] border border-[#343940] rounded"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <SelectControl
              label="Fit Mode"
              value={selectedLayer.fit}
              options={[
                { label: 'Contain', value: 'contain' },
                { label: 'Cover', value: 'cover' },
                { label: 'Stretch', value: 'stretch' }
              ]}
              onChange={v => updateArtworkLayer(selectedLayer.id, { fit: v as 'contain' | 'cover' | 'stretch' })}
            />
            <SelectControl
              label="Blend Mode"
              value={selectedLayer.blendMode}
              options={[
                { label: 'Normal', value: 'source-over' },
                { label: 'Multiply', value: 'multiply' },
                { label: 'Screen', value: 'screen' },
                { label: 'Overlay', value: 'overlay' },
                { label: 'Darken', value: 'darken' },
                { label: 'Lighten', value: 'lighten' }
              ]}
              onChange={v => updateArtworkLayer(selectedLayer.id, { blendMode: v as BlendModeType })}
            />
          </div>

          <SliderControl
            label="Scale"
            value={selectedLayer.scale}
            min={20}
            max={300}
            unit="%"
            onChange={v => updateArtworkLayer(selectedLayer.id, { scale: v })}
          />
          <div className="grid grid-cols-2 gap-2">
            <SliderControl
              label="Pos X"
              value={selectedLayer.x}
              min={-80}
              max={80}
              unit="%"
              onChange={v => updateArtworkLayer(selectedLayer.id, { x: v })}
            />
            <SliderControl
              label="Pos Y"
              value={selectedLayer.y}
              min={-80}
              max={80}
              unit="%"
              onChange={v => updateArtworkLayer(selectedLayer.id, { y: v })}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <SliderControl
              label="Rotation"
              value={selectedLayer.rotation}
              min={-180}
              max={180}
              unit="°"
              onChange={v => updateArtworkLayer(selectedLayer.id, { rotation: v })}
            />
            <SliderControl
              label="Opacity"
              value={selectedLayer.opacity}
              min={0}
              max={100}
              unit="%"
              onChange={v => updateArtworkLayer(selectedLayer.id, { opacity: v })}
            />
          </div>

          <ToggleControl
            label="Clip to Closed Region Polygons"
            checked={selectedLayer.clipToRegions}
            onChange={v => updateArtworkLayer(selectedLayer.id, { clipToRegions: v })}
          />

          <SelectControl
            label="Pattern Repeat"
            value={selectedLayer.patternRepeat}
            options={[
              { label: 'None (Single Placement)', value: 'none' },
              { label: 'Tile Repeat (Export PNG)', value: 'tile' }
            ]}
            onChange={v => updateArtworkLayer(selectedLayer.id, { patternRepeat: v as 'none' | 'tile' })}
          />

          <div className="pt-2 border-t border-[#343940] space-y-2">
            <div className="text-[10px] font-mono text-[#a4adb8]">COLOR ADJUSTMENTS</div>
            <div className="grid grid-cols-2 gap-2">
              <SliderControl
                label="Brightness"
                value={selectedLayer.brightness}
                min={30}
                max={200}
                unit="%"
                onChange={v => updateArtworkLayer(selectedLayer.id, { brightness: v })}
              />
              <SliderControl
                label="Contrast"
                value={selectedLayer.contrast}
                min={30}
                max={200}
                unit="%"
                onChange={v => updateArtworkLayer(selectedLayer.id, { contrast: v })}
              />
              <SliderControl
                label="Saturation"
                value={selectedLayer.saturation}
                min={0}
                max={200}
                unit="%"
                onChange={v => updateArtworkLayer(selectedLayer.id, { saturation: v })}
              />
              <SliderControl
                label="Hue"
                value={selectedLayer.hue}
                min={-180}
                max={180}
                unit="°"
                onChange={v => updateArtworkLayer(selectedLayer.id, { hue: v })}
              />
            </div>
          </div>

          <button
            data-testid="btn-export-clipped-artwork"
            aria-label="Export Clipped Artwork PNG"
            onClick={handleExportClipped}
            className="w-full py-2 bg-[#83ded0] text-[#10211e] font-bold rounded text-[11px]"
          >
            ↓ Export Clipped Artwork PNG
          </button>
        </div>
      )}
    </div>
  );
}
