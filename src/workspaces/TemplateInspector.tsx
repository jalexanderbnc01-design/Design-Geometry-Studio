import React, { useRef } from 'react';
import { useProject } from '../store/ProjectContext';
import { DEFAULT_TEMPLATE_PROCESSING } from '../store/ProjectContext';
import { SliderControl, ToggleControl, ExternalEngineButton } from '../components/EngineeringControl';

export function TemplateInspector() {
  const {
    templateProcessing,
    setTemplateProcessing,
    runTemplateProcessing,
    extractSvgRegions,
    svgSource,
    processedPreviewUrl,
    detectedPreviewRegions,
    setSourceData,
    notify
  } = useProject();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.name.toLowerCase().endsWith('.svg') || file.type === 'image/svg+xml') {
      const tr = new FileReader();
      tr.onload = () => {
        const svgText = String(tr.result || '');
        const url = URL.createObjectURL(new Blob([svgText], { type: 'image/svg+xml' }));
        const img = new Image();
        img.onload = () => setSourceData(url, file.name, img.naturalWidth || 1024, img.naturalHeight || 1024, svgText);
        img.src = url;
      };
      tr.readAsText(file);
    } else {
      const fr = new FileReader();
      fr.onload = () => {
        const img = new Image();
        img.onload = () => setSourceData(fr.result as string, file.name, img.naturalWidth, img.naturalHeight, '');
        img.src = fr.result as string;
      };
      fr.readAsDataURL(file);
    }
    e.target.value = '';
  };

  return (
    <div className="p-3.5 space-y-3.5">
      <div className="p-3 bg-[#15181c] border border-[#343940] rounded space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.6px] m-0">Image Processing (Canvas 2D)</h2>
          <button
            onClick={() => {
              setTemplateProcessing(DEFAULT_TEMPLATE_PROCESSING);
              notify('Template filters reset');
            }}
            className="text-[10px] font-mono text-[#83ded0] hover:underline"
          >
            Reset
          </button>
        </div>

        <SliderControl
          specId="tpl.brightness"
          label="Brightness"
          value={templateProcessing.brightness}
          min={-100}
          max={100}
          onChange={v => setTemplateProcessing({ brightness: v })}
        />
        <SliderControl
          specId="tpl.contrast"
          label="Contrast"
          value={templateProcessing.contrast}
          min={-100}
          max={100}
          onChange={v => setTemplateProcessing({ contrast: v })}
        />
        <ToggleControl
          specId="tpl.grayscale"
          label="Grayscale conversion"
          checked={templateProcessing.grayscale}
          onChange={v => setTemplateProcessing({ grayscale: v })}
        />
      </div>

      <div className="p-3 bg-[#15181c] border border-[#343940] rounded space-y-2.5">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.6px] m-0">Threshold &amp; Edge Detection</h2>
        <SliderControl
          specId="tpl.binaryThreshold"
          label="Binary Threshold"
          value={templateProcessing.binaryThreshold}
          min={0}
          max={255}
          onChange={v => setTemplateProcessing({ binaryThreshold: v })}
        />
        <ToggleControl
          specId="tpl.adaptiveThreshold"
          label="Adaptive Threshold"
          checked={templateProcessing.adaptiveThreshold}
          onChange={v => setTemplateProcessing({ adaptiveThreshold: v })}
        />
        {templateProcessing.adaptiveThreshold && (
          <SliderControl
            label="Adaptive Block Size"
            value={templateProcessing.adaptiveBlockSize}
            min={3}
            max={25}
            step={2}
            unit="px"
            onChange={v => setTemplateProcessing({ adaptiveBlockSize: v })}
          />
        )}
        <SliderControl
          specId="tpl.cannyLow"
          label="Canny Edge Low"
          value={templateProcessing.cannyLow}
          min={0}
          max={255}
          onChange={v => setTemplateProcessing({ cannyLow: v })}
        />
        <SliderControl
          specId="tpl.cannyHigh"
          label="Canny Edge High"
          value={templateProcessing.cannyHigh}
          min={0}
          max={255}
          onChange={v => setTemplateProcessing({ cannyHigh: v })}
        />
      </div>

      <div className="p-3 bg-[#15181c] border border-[#343940] rounded space-y-2.5">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.6px] m-0">Morphology &amp; Contours</h2>
        <SliderControl
          specId="tpl.blurRadius"
          label="Gaussian Blur"
          value={templateProcessing.blurRadius}
          min={0}
          max={6}
          unit="px"
          onChange={v => setTemplateProcessing({ blurRadius: v })}
        />
        <SliderControl
          specId="tpl.noiseReduction"
          label="Noise Reduction"
          value={templateProcessing.noiseReduction}
          min={0}
          max={4}
          onChange={v => setTemplateProcessing({ noiseReduction: v })}
        />
        <div className="grid grid-cols-2 gap-2">
          <SliderControl
            specId="tpl.erodeIterations"
            label="Erode"
            value={templateProcessing.erodeIterations}
            min={0}
            max={4}
            onChange={v => setTemplateProcessing({ erodeIterations: v })}
          />
          <SliderControl
            specId="tpl.dilateIterations"
            label="Dilate"
            value={templateProcessing.dilateIterations}
            min={0}
            max={4}
            onChange={v => setTemplateProcessing({ dilateIterations: v })}
          />
        </div>
        <SliderControl
          specId="tpl.minContourArea"
          label="Min Contour Area"
          value={templateProcessing.minContourArea}
          min={0.002}
          max={0.2}
          step={0.002}
          onChange={v => setTemplateProcessing({ minContourArea: v })}
        />
        <SliderControl
          specId="tpl.approxEpsilon"
          label="Contour Approximation"
          value={templateProcessing.approxEpsilon}
          min={0.001}
          max={0.03}
          step={0.001}
          onChange={v => setTemplateProcessing({ approxEpsilon: v })}
        />
      </div>

      <div className="p-3 bg-[#15181c] border border-[#343940] rounded space-y-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.6px] m-0">Comparison &amp; Execution</h2>
        <ToggleControl
          label="Original vs Processed Split"
          checked={templateProcessing.previewProcessed}
          onChange={v => setTemplateProcessing({ previewProcessed: v })}
        />
        <ToggleControl
          label="Detection Edge Preview"
          checked={templateProcessing.showDetectionPreview}
          onChange={v => setTemplateProcessing({ showDetectionPreview: v })}
        />
        {templateProcessing.previewProcessed && (
          <SliderControl
            label="Comparison Split"
            value={templateProcessing.compareSplit}
            min={0}
            max={100}
            unit="%"
            onChange={v => setTemplateProcessing({ compareSplit: v })}
          />
        )}

        <div className="grid grid-cols-2 gap-1.5 pt-1">
          <button
            onClick={() => {
              setTemplateProcessing({ previewProcessed: true });
              runTemplateProcessing(false);
            }}
            className="py-1.5 bg-[#25292f] border border-[#343940] rounded hover:border-[#83ded0] text-[11px]"
          >
            Preview Filters
          </button>
          <button
            onClick={() => runTemplateProcessing(true)}
            className="py-1.5 bg-[#83ded0] text-[#10211e] font-bold rounded text-[11px]"
          >
            ⌁ Detect &amp; Apply
          </button>
        </div>

        <input ref={fileInputRef} type="file" accept="image/*,.svg" onChange={handleUpload} hidden />
        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="py-1.5 bg-[#25292f] border border-[#343940] rounded hover:border-[#83ded0] text-[11px]"
          >
            Import File
          </button>
          <button
            onClick={extractSvgRegions}
            disabled={!svgSource}
            className="py-1.5 bg-[#25292f] border border-[#343940] rounded hover:border-[#83ded0] disabled:opacity-40 text-[11px]"
          >
            Read SVG
          </button>
        </div>

        {processedPreviewUrl && (
          <div className="text-[10px] font-mono text-[#b3db83] pt-1">
            Processed preview ready · {detectedPreviewRegions.length} contours
          </div>
        )}

        <div className="pt-2 border-t border-[#343940]">
          <ExternalEngineButton specId="tpl.sam2Segment" label="✧ Run SAM 2 Segmentation" />
        </div>
      </div>
    </div>
  );
}
