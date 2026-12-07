import React from 'react';
import { useProject } from '../store/ProjectContext';
import { SelectControl, SliderControl, ToggleControl, ExternalEngineButton } from '../components/EngineeringControl';
import { runNativeVectorTrace } from '../utilities/vectorTracing';
import { downloadText } from '../services/exportService';

export function VectorInspector() {
  const {
    source,
    width,
    height,
    vectorSettings,
    setVectorSettings,
    tracedSvgPreview,
    tracedNodeCount,
    setTracedResult,
    setViewportMode,
    activeViewportIndex,
    notify
  } = useProject();

  const handleRunTrace = async (applyToRegions: boolean) => {
    try {
      const res = await runNativeVectorTrace(source, width, height, vectorSettings);
      setTracedResult(res.svgText, res.nodeCount, applyToRegions ? res.regions : undefined);
      setViewportMode(activeViewportIndex, 'vector');
      notify(
        applyToRegions
          ? `Vectorized ${res.regions.length} paths (${res.nodeCount} nodes)`
          : `Previewed ${res.regions.length} SVG spline paths`
      );
    } catch {
      notify('Vector tracing failed on source template');
    }
  };

  return (
    <div className="p-3.5 space-y-3.5">
      <div className="p-3 bg-[#15181c] border border-[#343940] rounded space-y-2.5">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.6px] m-0">Tracing Configuration</h2>

        <SelectControl
          specId="vec.mode"
          label="Tracing Mode"
          value={vectorSettings.mode}
          options={[
            { label: 'Monochrome Silhouette', value: 'monochrome' },
            { label: 'Quantized Color', value: 'color' }
          ]}
          onChange={v => setVectorSettings({ mode: v as 'color' | 'monochrome' })}
        />

        <SliderControl
          specId="vec.colorPrecision"
          label="Color Precision"
          value={vectorSettings.colorPrecision}
          min={1}
          max={8}
          onChange={v => setVectorSettings({ colorPrecision: v })}
        />

        <SliderControl
          specId="vec.gradientStep"
          label="Gradient Handling"
          value={vectorSettings.gradientStep}
          min={4}
          max={128}
          step={4}
          onChange={v => setVectorSettings({ gradientStep: v })}
        />

        <SliderControl
          specId="vec.cornerThreshold"
          label="Corner Threshold"
          value={vectorSettings.cornerThreshold}
          min={15}
          max={165}
          step={5}
          unit="°"
          onChange={v => setVectorSettings({ cornerThreshold: v })}
        />

        <SelectControl
          specId="vec.curveFitting"
          label="Curve Fitting"
          value={vectorSettings.curveFitting}
          options={[
            { label: 'Cubic Spline', value: 'spline' },
            { label: 'Polygon', value: 'polygon' },
            { label: 'Pixel Steps', value: 'pixel' }
          ]}
          onChange={v => setVectorSettings({ curveFitting: v as 'spline' | 'polygon' | 'pixel' })}
        />

        <SliderControl
          specId="vec.pathPrecision"
          label="Path Precision"
          value={vectorSettings.pathPrecision}
          min={1}
          max={6}
          unit=" dec"
          onChange={v => setVectorSettings({ pathPrecision: v })}
        />
      </div>

      <div className="p-3 bg-[#15181c] border border-[#343940] rounded space-y-2.5">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.6px] m-0">Filtering &amp; Simplification</h2>

        <SliderControl
          specId="vec.filterSpeckle"
          label="Noise Filtering"
          value={vectorSettings.filterSpeckle}
          min={0}
          max={64}
          step={2}
          unit="px"
          onChange={v => setVectorSettings({ filterSpeckle: v })}
        />

        <SliderControl
          specId="vec.splineSmoothing"
          label="Spline Smoothing"
          value={vectorSettings.splineSmoothing}
          min={0}
          max={100}
          step={5}
          unit="%"
          onChange={v => setVectorSettings({ splineSmoothing: v })}
        />

        <SliderControl
          specId="vec.minRegionSize"
          label="Minimum Region Size"
          value={vectorSettings.minRegionSize}
          min={0.2}
          max={15}
          step={0.2}
          unit="%"
          onChange={v => setVectorSettings({ minRegionSize: v })}
        />

        <SliderControl
          specId="vec.nodeReduction"
          label="Node Reduction"
          value={vectorSettings.nodeReduction}
          min={0}
          max={90}
          step={5}
          unit="%"
          onChange={v => setVectorSettings({ nodeReduction: v })}
        />

        <ToggleControl
          label="Live Tracing Comparison"
          checked={vectorSettings.liveCompare}
          onChange={v => {
            setVectorSettings({ liveCompare: v });
            if (v) handleRunTrace(false);
          }}
        />
      </div>

      <div className="p-3 bg-[#15181c] border border-[#343940] rounded space-y-2">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={() => handleRunTrace(false)}
            className="py-1.5 bg-[#25292f] border border-[#343940] rounded hover:border-[#83ded0] text-[11px]"
          >
            Trace Preview
          </button>
          <button
            onClick={() => handleRunTrace(true)}
            className="py-1.5 bg-[#83ded0] text-[#10211e] font-bold rounded text-[11px]"
          >
            Apply SVG Paths
          </button>
        </div>

        {tracedSvgPreview && (
          <div className="space-y-1.5 pt-1">
            <div className="text-[10px] font-mono text-[#b3db83]">
              Traced SVG: {tracedNodeCount} total control nodes
            </div>
            <button
              onClick={() => {
                downloadText(tracedSvgPreview, 'traced_vectors.svg', 'image/svg+xml');
                notify('Downloaded traced SVG');
              }}
              className="w-full py-1.5 bg-[#25292f] border border-[#343940] rounded hover:border-[#83ded0] text-[11px]"
            >
              ↓ Download Traced SVG
            </button>
          </div>
        )}

        <div className="pt-2 border-t border-[#343940]">
          <ExternalEngineButton specId="vec.vtracerWasm" label="Run Full VTracer WASM" />
        </div>
      </div>
    </div>
  );
}
