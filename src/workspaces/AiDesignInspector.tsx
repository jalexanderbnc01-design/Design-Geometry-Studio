import React, { useRef } from 'react';
import { useProject } from '../store/ProjectContext';
import { SelectControl, SliderControl, ExternalEngineButton } from '../components/EngineeringControl';
import {
  downloadText,
  exportCanvasAsPng,
  renderMaskCanvas
} from '../services/exportService';

const AI_METHODS = [
  { id: 0, title: '01 · Text Prompt Only', desc: 'Coordinate-aware brief without raster reference' },
  { id: 1, title: '02 · Prompt + Reference Image', desc: 'Style/color transfer with style reference' },
  { id: 2, title: '03 · Prompt + Outline Image', desc: 'Boundary outline image guide' },
  { id: 3, title: '04 · Prompt + Mask + ControlNet', desc: 'Inpaint mask + Canny/contour ControlNet conditioning' },
  { id: 4, title: '05 · AI Artwork + Vector Clipping', desc: 'Unconstrained AI art enforced by SVG region clip' }
];

export function AiDesignInspector() {
  const {
    surface,
    width,
    height,
    regions,
    selectedRegionId,
    aiSettings,
    setAiSettings,
    setWorkspace,
    notify
  } = useProject();

  const refInputRef = useRef<HTMLInputElement>(null);

  const handleUploadRef = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fr = new FileReader();
    fr.onload = () => {
      setAiSettings({ referenceImageUrl: fr.result as string, referenceFilename: file.name });
      notify(`Loaded style reference: ${file.name}`);
    };
    fr.readAsDataURL(file);
    e.target.value = '';
  };

  const handleBuildPrompt = () => {
    const lines = regions
      .filter(r => r.outer.length >= 3)
      .map(
        r =>
          `${r.id} — ${r.name} (${r.verified ? 'verified' : 'DRAFT'}): ${
            r.instruction || 'Follow main direction'
          }. Outer: ${JSON.stringify(r.outer.map(p => p.map(v => +v.toFixed(4))))}`
      );

    const promptText = `Create flat 2D textile production artwork for ${aiSettings.product} (${surface} surface).

METHOD
${AI_METHODS[aiSettings.activeMethod]?.title || 'Method 03'} · Model: ${aiSettings.model}

DESIGN DIRECTION
${aiSettings.concept}
Symmetry rule: ${aiSettings.symmetry}.

GEOMETRY COORDINATES (${width}x${height}, normalized 0-1 top-left)
${lines.join('\n')}

NEGATIVE CONSTRAINTS
${aiSettings.negativePrompt}

OUTPUT SPECIFICATION
Resolution ${aiSettings.outputWidth}x${aiSettings.outputHeight}. Match flat template proportions strictly.`;

    setAiSettings({ positivePrompt: promptText });
    notify('Generated geometry-aware prompt');
  };

  const handleExportAssets = async () => {
    const promptToExport = aiSettings.positivePrompt || `${aiSettings.product}\n${aiSettings.concept}`;
    downloadText(promptToExport, `xelime_prompt_m${aiSettings.activeMethod + 1}.txt`);

    const targetId = aiSettings.maskSource === 'selected-region' ? selectedRegionId : null;
    const maskCanvas = await renderMaskCanvas(regions, width, height, targetId);
    await exportCanvasAsPng(maskCanvas, `xelime_mask_${aiSettings.maskSource}.png`);

    const workflowJson = {
      method: AI_METHODS[aiSettings.activeMethod]?.title,
      surface,
      model: aiSettings.model,
      seed: aiSettings.seed,
      steps: aiSettings.steps,
      cfgScale: aiSettings.cfgScale,
      denoiseStrength: aiSettings.denoiseStrength,
      controlNetWeight: aiSettings.controlNetWeight,
      conditioningStart: aiSettings.conditioningStart,
      conditioningEnd: aiSettings.conditioningEnd,
      outputWidth: aiSettings.outputWidth,
      outputHeight: aiSettings.outputHeight,
      positivePrompt: promptToExport,
      negativePrompt: aiSettings.negativePrompt,
      regions
    };
    downloadText(JSON.stringify(workflowJson, null, 2), 'comfyui_workflow_spec.json', 'application/json');

    const entry = {
      id: Date.now().toString(36),
      timestamp: new Date().toLocaleTimeString(),
      method: aiSettings.activeMethod,
      model: aiSettings.model,
      seed: aiSettings.seed,
      prompt: promptToExport.slice(0, 90),
      status: 'exported-package' as const
    };
    setAiSettings({ history: [entry, ...aiSettings.history.slice(0, 9)] });
    notify('Exported prompt .txt, mask PNG, and ComfyUI JSON spec');
  };

  return (
    <div className="p-3.5 space-y-3.5">
      {/* 5 Methods */}
      <div className="p-3 bg-[#15181c] border border-[#343940] rounded space-y-1.5">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.6px] m-0">Generation Method (1–5)</h2>
        {AI_METHODS.map(m => {
          const active = aiSettings.activeMethod === m.id;
          return (
            <button
              key={m.id}
              onClick={() => setAiSettings({ activeMethod: m.id })}
              className={`w-full text-left p-2 rounded border transition-colors ${
                active ? 'bg-[#20312f] border-[#83ded0]' : 'bg-[#121518] border-[#343940] hover:border-[#83ded0]'
              }`}
            >
              <div className="text-[11px] font-semibold text-[#e7e9ed]">{m.title}</div>
              <div className="text-[10px] text-[#a4adb8]">{m.desc}</div>
            </button>
          );
        })}
      </div>

      {/* Creative Brief & Prompts */}
      <div className="p-3 bg-[#15181c] border border-[#343940] rounded space-y-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.6px] m-0">Prompts &amp; Direction</h2>
        <input
          value={aiSettings.product}
          onChange={e => setAiSettings({ product: e.target.value })}
          placeholder="Product / Brand"
          className="w-full bg-[#121518] border border-[#343940] rounded px-2 py-1.5 text-xs"
        />
        <textarea
          rows={2}
          value={aiSettings.concept}
          onChange={e => setAiSettings({ concept: e.target.value })}
          placeholder="Creative direction"
          className="w-full bg-[#121518] border border-[#343940] rounded p-2 text-[11px]"
        />
        <button
          onClick={handleBuildPrompt}
          className="w-full py-1.5 bg-[#83ded0] text-[#10211e] font-bold rounded text-[11px]"
        >
          ✧ Build Geometry-Aware Prompt
        </button>
        <label className="block text-[10px] text-[#a4adb8]">Positive Prompt</label>
        <textarea
          rows={4}
          value={aiSettings.positivePrompt}
          onChange={e => setAiSettings({ positivePrompt: e.target.value })}
          placeholder="Click Build Geometry-Aware Prompt..."
          className="w-full bg-[#121518] border border-[#343940] rounded p-2 font-mono text-[10px]"
        />
        <label className="block text-[10px] text-[#a4adb8]">Negative Prompt</label>
        <textarea
          rows={2}
          value={aiSettings.negativePrompt}
          onChange={e => setAiSettings({ negativePrompt: e.target.value })}
          className="w-full bg-[#121518] border border-[#343940] rounded p-2 font-mono text-[10px]"
        />
      </div>

      {/* Reference, Mask & ControlNet Conditioning */}
      <div className="p-3 bg-[#15181c] border border-[#343940] rounded space-y-2.5">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.6px] m-0">Conditioning &amp; Sampler</h2>

        <input ref={refInputRef} type="file" accept="image/*" onChange={handleUploadRef} hidden />
        <div className="flex items-center justify-between gap-2">
          <button
            onClick={() => refInputRef.current?.click()}
            className="px-2.5 py-1.5 bg-[#25292f] border border-[#343940] rounded hover:border-[#83ded0] text-[11px]"
          >
            ＋ Style Reference
          </button>
          <span className="text-[10px] font-mono text-[#a4adb8] truncate">
            {aiSettings.referenceFilename || 'No reference image'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <SelectControl
            label="Mask Source"
            value={aiSettings.maskSource}
            options={[
              { label: 'All Regions', value: 'all-regions' },
              { label: 'Selected Only', value: 'selected-region' },
              { label: 'Inner Guides', value: 'inner-guides' }
            ]}
            onChange={v => setAiSettings({ maskSource: v as 'all-regions' | 'selected-region' | 'inner-guides' })}
          />
          <SelectControl
            label="Control Image"
            value={aiSettings.controlImageType}
            options={[
              { label: 'Contour Outline', value: 'contour-outline' },
              { label: 'Canny Edges', value: 'canny-edges' },
              { label: 'Raw Template', value: 'template-raw' }
            ]}
            onChange={v => setAiSettings({ controlImageType: v as 'contour-outline' | 'canny-edges' | 'template-raw' })}
          />
        </div>

        <SelectControl
          label="Diffusion Model"
          value={aiSettings.model}
          options={[
            { label: 'FLUX.1 Dev', value: 'flux-1-dev' },
            { label: 'SDXL Base 1.0', value: 'sdxl-base-1.0' },
            { label: 'SD 1.5 ControlNet', value: 'sd15-controlnet' }
          ]}
          onChange={v => setAiSettings({ model: v as 'flux-1-dev' | 'sdxl-base-1.0' | 'sd15-controlnet' })}
        />

        <div className="flex items-center gap-2">
          <div className="flex-1">
            <label className="block text-[10px] text-[#a4adb8] mb-0.5">Seed</label>
            <input
              type="number"
              value={aiSettings.seed}
              onChange={e => setAiSettings({ seed: Number(e.target.value) })}
              className="w-full bg-[#121518] border border-[#343940] rounded px-2 py-1 font-mono text-[11px]"
            />
          </div>
          <button
            onClick={() => setAiSettings({ seed: Math.floor(Math.random() * 9999999) })}
            className="mt-4 px-2 py-1 bg-[#25292f] border border-[#343940] rounded text-[10px] hover:border-[#83ded0]"
          >
            Random
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <SliderControl
            label="Steps"
            value={aiSettings.steps}
            min={8}
            max={60}
            onChange={v => setAiSettings({ steps: v })}
          />
          <SliderControl
            label="CFG Guidance"
            value={aiSettings.cfgScale}
            min={1}
            max={15}
            step={0.5}
            onChange={v => setAiSettings({ cfgScale: v })}
          />
          <SliderControl
            label="Denoise"
            value={aiSettings.denoiseStrength}
            min={0.1}
            max={1}
            step={0.05}
            onChange={v => setAiSettings({ denoiseStrength: v })}
          />
          <SliderControl
            label="ControlNet Wt"
            value={aiSettings.controlNetWeight}
            min={0}
            max={1.5}
            step={0.05}
            onChange={v => setAiSettings({ controlNetWeight: v })}
          />
          <SliderControl
            label="Cond Start"
            value={aiSettings.conditioningStart}
            min={0}
            max={0.8}
            step={0.05}
            onChange={v => setAiSettings({ conditioningStart: v })}
          />
          <SliderControl
            label="Cond End"
            value={aiSettings.conditioningEnd}
            min={0.2}
            max={1}
            step={0.05}
            onChange={v => setAiSettings({ conditioningEnd: v })}
          />
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          <div>
            <label className="block text-[9px] text-[#a4adb8]">Out W</label>
            <input
              type="number"
              value={aiSettings.outputWidth}
              onChange={e => setAiSettings({ outputWidth: Number(e.target.value) })}
              className="w-full bg-[#121518] border border-[#343940] rounded px-1.5 py-1 font-mono text-[10px]"
            />
          </div>
          <div>
            <label className="block text-[9px] text-[#a4adb8]">Out H</label>
            <input
              type="number"
              value={aiSettings.outputHeight}
              onChange={e => setAiSettings({ outputHeight: Number(e.target.value) })}
              className="w-full bg-[#121518] border border-[#343940] rounded px-1.5 py-1 font-mono text-[10px]"
            />
          </div>
          <div>
            <label className="block text-[9px] text-[#a4adb8]">Batch</label>
            <input
              type="number"
              min={1}
              max={8}
              value={aiSettings.batchSize}
              onChange={e => setAiSettings({ batchSize: Number(e.target.value) })}
              className="w-full bg-[#121518] border border-[#343940] rounded px-1.5 py-1 font-mono text-[10px]"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5 pt-1">
          <button
            onClick={handleExportAssets}
            className="py-1.5 bg-[#83ded0] text-[#10211e] font-bold rounded text-[11px]"
          >
            ↓ Export Assets
          </button>
          <button
            onClick={() => setWorkspace('artwork')}
            className="py-1.5 bg-[#25292f] border border-[#343940] rounded hover:border-[#83ded0] text-[11px]"
          >
            Clip in Artwork →
          </button>
        </div>

        <div className="pt-2 border-t border-[#343940]">
          <ExternalEngineButton specId="ai.executeComfy" label="▶ Queue ComfyUI Generation" />
        </div>
      </div>

      {/* History */}
      {aiSettings.history.length > 0 && (
        <div className="p-3 bg-[#15181c] border border-[#343940] rounded space-y-1.5">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.6px] m-0">Package History</h2>
          {aiSettings.history.map(h => (
            <div key={h.id} className="p-1.5 bg-[#121518] border border-[#343940] rounded text-[10px]">
              <div className="flex justify-between font-mono text-[#83ded0]">
                <span>{h.model} · M{h.method + 1}</span>
                <span>{h.timestamp}</span>
              </div>
              <div className="text-[#a4adb8] truncate">Seed {h.seed} — {h.prompt}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
