import { RecordedWorkflow, WorkflowStep } from '../../contracts/aiControlContracts';

export const PRESET_WORKFLOWS: RecordedWorkflow[] = [
  {
    id: 'wf-template-scan',
    name: 'Template Scanning',
    description: 'Navigate to Template Studio, run Canvas 2D threshold scan, and inspect extracted regions.',
    createdAt: '2026-12-06T00:00:00Z',
    parameters: { workspace: 'import' },
    steps: [
      { id: 's1', order: 1, label: 'Open Template Studio', origin: 'native-command', toolOrCommandId: 'cmd.switchWorkspace', args: { workspace: '{{workspace}}' } },
      { id: 's2', order: 2, label: 'Scan template contours', origin: 'native-command', toolOrCommandId: 'cmd.scanGeometry', args: { applyDetected: true }, checkpoint: 'Check contour regions created' },
      { id: 's3', order: 3, label: 'Inspect updated project state', origin: 'native-command', toolOrCommandId: 'cmd.inspectState', args: {} }
    ]
  },
  {
    id: 'wf-geometry-verify',
    name: 'Geometry Verification',
    description: 'Open Geometry Studio, select region, verify polygon winding & topology.',
    createdAt: '2026-12-06T00:00:00Z',
    parameters: { regionId: 'R02' },
    steps: [
      { id: 's1', order: 1, label: 'Open Geometry Studio', origin: 'native-command', toolOrCommandId: 'cmd.switchWorkspace', args: { workspace: 'geometry' } },
      { id: 's2', order: 2, label: 'Select target region', origin: 'native-command', toolOrCommandId: 'cmd.selectRegion', args: { regionId: '{{regionId}}' } },
      { id: 's3', order: 3, label: 'Verify topology & lock status', origin: 'native-command', toolOrCommandId: 'cmd.verifyBoundary', args: {}, checkpoint: 'All valid regions marked verified' }
    ]
  },
  {
    id: 'wf-artwork-placement',
    name: 'Artwork Placement',
    description: 'Open Artwork Studio, generate a procedural print layer, transform & clip to regions.',
    createdAt: '2026-12-06T00:00:00Z',
    parameters: { layerName: 'Architectural Sample', scale: '110', opacity: '95' },
    steps: [
      { id: 's1', order: 1, label: 'Open Artwork Studio', origin: 'native-command', toolOrCommandId: 'cmd.switchWorkspace', args: { workspace: 'artwork' } },
      { id: 's2', order: 2, label: 'Create procedural sample print', origin: 'native-command', toolOrCommandId: 'cmd.createArtworkLayer', args: { kind: 'sample', name: '{{layerName}}' } },
      { id: 's3', order: 3, label: 'Scale & enable polygon clipping', origin: 'native-command', toolOrCommandId: 'cmd.transformArtwork', args: { scale: '{{scale}}', opacity: '{{opacity}}', clipToRegions: true }, checkpoint: 'Clipped artwork visible in viewport' }
    ]
  },
  {
    id: 'wf-controlnet-prep',
    name: 'ControlNet Preparation',
    description: 'Configure ControlNet viewport, build geometry-aware AI prompt, and export PNG segmentation mask.',
    createdAt: '2026-12-06T00:00:00Z',
    parameters: { concept: 'Minimal architectural seam geometry with silver reflective trim' },
    steps: [
      { id: 's1', order: 1, label: 'Open AI Design Studio', origin: 'native-command', toolOrCommandId: 'cmd.switchWorkspace', args: { workspace: 'ai-design' } },
      { id: 's2', order: 2, label: 'Switch viewport to ControlNet view', origin: 'native-command', toolOrCommandId: 'cmd.setViewportLayout', args: { layout: 'dual', primaryMode: 'controlnet' } },
      { id: 's3', order: 3, label: 'Generate normalized AI prompt', origin: 'native-command', toolOrCommandId: 'cmd.generateAiPrompt', args: { method: 2, concept: '{{concept}}' } },
      { id: 's4', order: 4, label: 'Export PNG mask map', origin: 'native-command', toolOrCommandId: 'cmd.exportMaskPng', args: { selectedOnly: false } }
    ]
  },
  {
    id: 'wf-blender-export',
    name: 'Blender Export',
    description: 'Verify geometry, open Blender Bridge, switch to quad view with Spatial 3D + UV, and bundle .slategarment.',
    createdAt: '2026-12-06T00:00:00Z',
    parameters: {},
    steps: [
      { id: 's1', order: 1, label: 'Verify all regions before interchange', origin: 'native-command', toolOrCommandId: 'cmd.verifyBoundary', args: {} },
      { id: 's2', order: 2, label: 'Open Blender Bridge', origin: 'native-command', toolOrCommandId: 'cmd.switchWorkspace', args: { workspace: 'blender' } },
      { id: 's3', order: 3, label: 'Inspect quad viewport layout', origin: 'native-command', toolOrCommandId: 'cmd.setViewportLayout', args: { layout: 'quad', primaryMode: 'spatial-3d' } },
      { id: 's4', order: 4, label: 'Export .slategarment archive', origin: 'native-command', toolOrCommandId: 'cmd.exportGarmentPackage', args: {}, checkpoint: '.slategarment ZIP generated' }
    ]
  },
  {
    id: 'wf-production-validation',
    name: 'Production Validation',
    description: 'Switch to Production Studio, validate region topology, and export SVG boundary map.',
    createdAt: '2026-12-06T00:00:00Z',
    parameters: {},
    steps: [
      { id: 's1', order: 1, label: 'Open Production Studio', origin: 'native-command', toolOrCommandId: 'cmd.switchWorkspace', args: { workspace: 'production' } },
      { id: 's2', order: 2, label: 'Inspect production state', origin: 'native-command', toolOrCommandId: 'cmd.inspectState', args: {} },
      { id: 's3', order: 3, label: 'Export clean SVG boundaries', origin: 'native-command', toolOrCommandId: 'cmd.exportSvg', args: {}, checkpoint: 'Production SVG exported cleanly' }
    ]
  }
];

export function substituteWorkflowArgs(
  args: Record<string, unknown>,
  params: Record<string, string>
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(args)) {
    if (typeof v === 'string' && v.startsWith('{{') && v.endsWith('}}')) {
      const paramKey = v.slice(2, -2).trim();
      const sub = params[paramKey];
      if (sub !== undefined) {
        if (!Number.isNaN(Number(sub)) && sub.trim() !== '') out[k] = Number(sub);
        else out[k] = sub;
      } else {
        out[k] = v;
      }
    } else {
      out[k] = v;
    }
  }
  return out;
}

export function serializeWorkflowJson(workflow: RecordedWorkflow): string {
  return JSON.stringify(workflow, null, 2);
}

export function parseWorkflowJson(raw: string): RecordedWorkflow {
  const parsed = JSON.parse(raw) as Partial<RecordedWorkflow>;
  if (!parsed.name || !Array.isArray(parsed.steps)) {
    throw new Error('Invalid workflow JSON: missing name or steps array');
  }
  const steps: WorkflowStep[] = parsed.steps.map((s, idx) => ({
    id: s.id || `wf-step-${idx + 1}`,
    order: idx + 1,
    label: String(s.label || s.toolOrCommandId || `Step ${idx + 1}`),
    origin: s.origin === 'playwright-browser' ? 'playwright-browser' : 'native-command',
    toolOrCommandId: String(s.toolOrCommandId || 'cmd.inspectState'),
    args: (s.args && typeof s.args === 'object' ? s.args : {}) as Record<string, unknown>,
    checkpoint: s.checkpoint
  }));
  return {
    id: parsed.id || `wf-import-${Date.now()}`,
    name: String(parsed.name),
    description: String(parsed.description || 'Imported workflow'),
    createdAt: parsed.createdAt || new Date().toISOString(),
    parameters: (parsed.parameters && typeof parsed.parameters === 'object' ? parsed.parameters : {}) as Record<string, string>,
    steps
  };
}
