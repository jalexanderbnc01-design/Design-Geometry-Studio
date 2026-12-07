import {
  NativeCommandSpec,
  PermissionRiskLevel
} from '../contracts/aiControlContracts';
import {
  SurfaceId,
  WorkspaceId,
  ViewportLayoutMode,
  ViewportMode,
  RegionPoint,
  ArtworkLayerItem,
  Region
} from '../types/dgs';
import {
  buildBoundarySvgString,
  createProceduralSampleArtworkDataUrl,
  downloadText,
  exportCanvasAsPng,
  exportSlateGarmentPackage,
  renderMaskCanvas,
  renderMaskedArtworkCanvas
} from '../services/exportService';
import { validateRegionGeometry } from '../utilities/geometryMath';

export interface AppBridgeContext {
  getState: () => {
    projectName: string;
    surface: SurfaceId;
    workspace: WorkspaceId;
    width: number;
    height: number;
    physicalW: number;
    physicalH: number;
    source: string;
    regions: Region[];
    selectedRegionId: string | null;
    boundaryType: 'outer' | 'inner';
    seams: unknown[];
    artworkLayers: ArtworkLayerItem[];
    selectedArtworkId: string | null;
    viewportLayout: ViewportLayoutMode;
    viewportModes: ViewportMode[];
    aiSettings: Record<string, unknown>;
    patternSettings: Record<string, unknown>;
    simulationSettings: Record<string, unknown>;
    productionSettings: Record<string, unknown>;
    historyCount: number;
    futureCount: number;
  };
  actions: {
    setWorkspace: (w: WorkspaceId) => void;
    setSurface: (s: SurfaceId) => void;
    setViewportLayout: (l: ViewportLayoutMode) => void;
    setViewportMode: (idx: number, mode: ViewportMode) => void;
    setSelectedRegionId: (id: string | null) => void;
    updateRegion: (id: string, fields: Partial<Region>, label?: string) => void;
    verifyRegion: (id: string) => void;
    addRegion: (reg?: Partial<Region>) => Region;
    deleteRegion: (id: string) => void;
    runTemplateProcessing: (applyDetected?: boolean) => Promise<void>;
    extractSvgRegions: () => void;
    addArtworkLayer: (layer: Omit<ArtworkLayerItem, 'id'>) => string;
    updateArtworkLayer: (id: string, fields: Partial<ArtworkLayerItem>) => void;
    setAiSettings: (fields: Record<string, unknown>) => void;
    saveToLocalLibrary: () => Promise<void>;
    exportProjectJson: () => void;
    undo: () => void;
    redo: () => void;
    notify: (msg: string) => void;
  };
}

export const NATIVE_COMMAND_SPECS: NativeCommandSpec[] = [
  {
    id: 'cmd.inspectState',
    name: 'Inspect Project State',
    description: 'Read current project workspace, surface, regions, verification status, artwork layers, and dimensions without mutating state.',
    category: 'project',
    riskLevel: 'read-only',
    parametersSchema: {}
  },
  {
    id: 'cmd.switchWorkspace',
    name: 'Switch Workspace',
    description: 'Switch the active Design Geometry Studio workspace tab (01–11).',
    category: 'navigation',
    riskLevel: 'mutating',
    parametersSchema: {
      workspace: {
        type: 'string',
        required: true,
        description: 'One of: import, geometry, vector, pattern, artwork, ai-design, studio-3d, sewing, simulation, blender, production'
      }
    }
  },
  {
    id: 'cmd.switchSurface',
    name: 'Switch Product Surface',
    description: 'Switch active template surface (Front, Back, Left, Right, Other).',
    category: 'navigation',
    riskLevel: 'mutating',
    parametersSchema: {
      surface: { type: 'string', required: true, description: 'Front, Back, Left, Right, or Other' }
    }
  },
  {
    id: 'cmd.setViewportLayout',
    name: 'Set Viewport Layout',
    description: 'Change viewport grid layout (single, dual, quad) and optional primary viewport mode.',
    category: 'navigation',
    riskLevel: 'mutating',
    parametersSchema: {
      layout: { type: 'string', required: true, description: 'single, dual, or quad' },
      primaryMode: { type: 'string', description: 'Optional ViewportMode for Viewport #1' }
    }
  },
  {
    id: 'cmd.scanGeometry',
    name: 'Scan Template Geometry',
    description: 'Run native Canvas 2D template thresholding and contour scan to extract panel regions.',
    category: 'template',
    riskLevel: 'overwrite',
    parametersSchema: {
      applyDetected: { type: 'boolean', description: 'If true, replaces current regions with detected contours' }
    }
  },
  {
    id: 'cmd.extractSvgPaths',
    name: 'Extract SVG Paths',
    description: 'Sample closed SVG paths from the currently imported SVG template.',
    category: 'template',
    riskLevel: 'overwrite',
    parametersSchema: {}
  },
  {
    id: 'cmd.selectRegion',
    name: 'Select Design Region',
    description: 'Select a garment panel or design region by ID (e.g. R01, R02).',
    category: 'geometry',
    riskLevel: 'mutating',
    parametersSchema: {
      regionId: { type: 'string', required: true, description: 'Region ID such as R01, R02' }
    }
  },
  {
    id: 'cmd.editCoordinates',
    name: 'Edit Region Coordinates',
    description: 'Update normalized coordinates (0–1) of a specific vertex or full boundary on a region.',
    category: 'geometry',
    riskLevel: 'mutating',
    parametersSchema: {
      regionId: { type: 'string', required: true, description: 'Target region ID' },
      vertexIndex: { type: 'number', description: '0-based vertex index to update' },
      x: { type: 'number', description: 'Normalized X coordinate (0.0 to 1.0)' },
      y: { type: 'number', description: 'Normalized Y coordinate (0.0 to 1.0)' }
    }
  },
  {
    id: 'cmd.verifyBoundary',
    name: 'Verify Region Boundary',
    description: 'Validate polygon topology and mark the specified region (or all valid regions) as verified.',
    category: 'geometry',
    riskLevel: 'mutating',
    parametersSchema: {
      regionId: { type: 'string', description: 'Target region ID, or omit to verify all valid unverified regions' }
    }
  },
  {
    id: 'cmd.deleteRegion',
    name: 'Delete Region',
    description: 'Remove a region from the current surface (destructive operation requiring confirmation).',
    category: 'geometry',
    riskLevel: 'destructive',
    parametersSchema: {
      regionId: { type: 'string', required: true, description: 'Region ID to delete' }
    }
  },
  {
    id: 'cmd.createArtworkLayer',
    name: 'Create Artwork Layer',
    description: 'Add a procedural sample artwork, text callout, or geometric vector shape layer.',
    category: 'artwork',
    riskLevel: 'mutating',
    parametersSchema: {
      kind: { type: 'string', required: true, description: 'sample | text | vector' },
      name: { type: 'string', description: 'Layer display name' },
      textContent: { type: 'string', description: 'Text content when kind=text' }
    }
  },
  {
    id: 'cmd.transformArtwork',
    name: 'Transform Artwork Layer',
    description: 'Adjust x, y, scale, rotation, opacity, or clipping on the selected artwork layer.',
    category: 'artwork',
    riskLevel: 'mutating',
    parametersSchema: {
      layerId: { type: 'string', description: 'Target layer ID (defaults to selected layer)' },
      x: { type: 'number', description: 'Horizontal offset percentage (-80 to 80)' },
      y: { type: 'number', description: 'Vertical offset percentage (-80 to 80)' },
      scale: { type: 'number', description: 'Scale percentage (20 to 300)' },
      rotation: { type: 'number', description: 'Rotation degrees (-180 to 180)' },
      opacity: { type: 'number', description: 'Opacity percentage (0 to 100)' },
      clipToRegions: { type: 'boolean', description: 'Clip artwork inside closed regions' }
    }
  },
  {
    id: 'cmd.generateAiPrompt',
    name: 'Generate AI Design Prompt',
    description: 'Assemble a geometry-aware creative prompt referencing active regions and normalized coordinates.',
    category: 'ai-design',
    riskLevel: 'mutating',
    parametersSchema: {
      method: { type: 'number', description: 'Method index 0..4' },
      concept: { type: 'string', description: 'Optional design direction update' }
    }
  },
  {
    id: 'cmd.exportMaskPng',
    name: 'Export PNG Mask',
    description: 'Render and download a high-contrast black/white PNG mask for all regions or the selected region.',
    category: 'export',
    riskLevel: 'mutating',
    parametersSchema: {
      selectedOnly: { type: 'boolean', description: 'Export mask only for currently selected region' }
    }
  },
  {
    id: 'cmd.exportSvg',
    name: 'Export SVG Boundary Map',
    description: 'Generate and download clean SVG vector paths for all current regions.',
    category: 'export',
    riskLevel: 'mutating',
    parametersSchema: {}
  },
  {
    id: 'cmd.exportPng',
    name: 'Export Clipped Artwork PNG',
    description: 'Render and download the composited artwork layers clipped to active region boundaries.',
    category: 'export',
    riskLevel: 'mutating',
    parametersSchema: {}
  },
  {
    id: 'cmd.exportGarmentPackage',
    name: 'Export .slategarment Package',
    description: 'Package geometry, SVG boundaries, PNG masks, artwork, and seams into a .slategarment ZIP archive.',
    category: 'export',
    riskLevel: 'mutating',
    parametersSchema: {}
  },
  {
    id: 'cmd.saveProject',
    name: 'Save Project Snapshot',
    description: 'Persist current project state to local IndexedDB project library.',
    category: 'project',
    riskLevel: 'overwrite',
    parametersSchema: {}
  },
  {
    id: 'cmd.undo',
    name: 'Undo Operation',
    description: 'Revert the most recent geometry or layer operation from the history stack.',
    category: 'project',
    riskLevel: 'mutating',
    parametersSchema: {}
  },
  {
    id: 'cmd.redo',
    name: 'Redo Operation',
    description: 'Reapply the last undone operation from the future stack.',
    category: 'project',
    riskLevel: 'mutating',
    parametersSchema: {}
  }
];

export function getNativeCommandSpec(id: string): NativeCommandSpec | undefined {
  return NATIVE_COMMAND_SPECS.find(c => c.id === id);
}

export function getCommandRiskLevel(id: string): PermissionRiskLevel {
  return getNativeCommandSpec(id)?.riskLevel || 'mutating';
}

export async function executeNativeCommand(
  commandId: string,
  args: Record<string, unknown>,
  bridge: AppBridgeContext
): Promise<{ success: boolean; data?: unknown; message: string }> {
  const st = bridge.getState();
  const act = bridge.actions;

  switch (commandId) {
    case 'cmd.inspectState': {
      return {
        success: true,
        message: `Inspected ${st.projectName} (${st.surface}, ${st.regions.length} regions, workspace=${st.workspace})`,
        data: {
          projectName: st.projectName,
          surface: st.surface,
          workspace: st.workspace,
          canvasPx: { width: st.width, height: st.height },
          physicalMm: { width: st.physicalW, height: st.physicalH },
          selectedRegionId: st.selectedRegionId,
          regions: st.regions.map(r => ({
            id: r.id,
            name: r.name,
            vertices: r.outer.length,
            verified: r.verified,
            valid: validateRegionGeometry(r).valid
          })),
          artworkLayers: st.artworkLayers.map(l => ({ id: l.id, name: l.name, visible: l.visible, type: l.type })),
          historyLength: st.historyCount
        }
      };
    }

    case 'cmd.switchWorkspace': {
      const ws = String(args.workspace || '') as WorkspaceId;
      const valid: WorkspaceId[] = [
        'import', 'geometry', 'vector', 'pattern', 'artwork', 'ai-design',
        'studio-3d', 'sewing', 'simulation', 'blender', 'production'
      ];
      if (!valid.includes(ws)) return { success: false, message: `Invalid workspace: ${ws}` };
      act.setWorkspace(ws);
      return { success: true, message: `Switched workspace to ${ws}` };
    }

    case 'cmd.switchSurface': {
      const surface = String(args.surface || '') as SurfaceId;
      if (!['Front', 'Back', 'Left', 'Right', 'Other'].includes(surface)) {
        return { success: false, message: `Invalid surface: ${surface}` };
      }
      act.setSurface(surface);
      return { success: true, message: `Switched active surface to ${surface}` };
    }

    case 'cmd.setViewportLayout': {
      const layout = String(args.layout || 'single') as ViewportLayoutMode;
      if (!['single', 'dual', 'quad'].includes(layout)) {
        return { success: false, message: `Invalid layout: ${layout}` };
      }
      act.setViewportLayout(layout);
      if (args.primaryMode) {
        act.setViewportMode(0, String(args.primaryMode) as ViewportMode);
      }
      return { success: true, message: `Set viewport layout to ${layout}` };
    }

    case 'cmd.scanGeometry': {
      const applyDetected = args.applyDetected !== false;
      await act.runTemplateProcessing(applyDetected);
      return { success: true, message: `Executed Canvas 2D template scan (apply=${applyDetected})` };
    }

    case 'cmd.extractSvgPaths': {
      act.extractSvgRegions();
      return { success: true, message: 'Triggered SVG path extraction' };
    }

    case 'cmd.selectRegion': {
      const id = String(args.regionId || '');
      const found = st.regions.find(r => r.id === id);
      if (!found) return { success: false, message: `Region ${id} not found` };
      act.setSelectedRegionId(id);
      return { success: true, message: `Selected region ${id} (${found.name})` };
    }

    case 'cmd.editCoordinates': {
      const id = String(args.regionId || st.selectedRegionId || '');
      const reg = st.regions.find(r => r.id === id);
      if (!reg) return { success: false, message: `Region ${id} not found` };
      const idx = Number(args.vertexIndex ?? 0);
      const x = Number(args.x);
      const y = Number(args.y);
      if (Number.isNaN(x) || Number.isNaN(y) || x < 0 || x > 1 || y < 0 || y > 1) {
        return { success: false, message: 'Coordinates x and y must be numbers within [0, 1]' };
      }
      if (idx < 0 || idx >= reg.outer.length) {
        return { success: false, message: `Vertex index ${idx} out of range (0..${reg.outer.length - 1})` };
      }
      const nextOuter = [...reg.outer];
      nextOuter[idx] = [+x.toFixed(4), +y.toFixed(4)] as RegionPoint;
      act.updateRegion(id, { outer: nextOuter }, `AI edit ${id} vertex #${idx + 1}`);
      return { success: true, message: `Updated ${id} vertex #${idx + 1} to (${x.toFixed(4)}, ${y.toFixed(4)})` };
    }

    case 'cmd.verifyBoundary': {
      const id = args.regionId ? String(args.regionId) : null;
      if (id) {
        const reg = st.regions.find(r => r.id === id);
        if (!reg) return { success: false, message: `Region ${id} not found` };
        const val = validateRegionGeometry(reg);
        if (!val.valid) return { success: false, message: `Validation failed for ${id}: ${val.issues.join(' ')}` };
        if (!reg.verified) act.verifyRegion(id);
        return { success: true, message: `Verified region ${id}` };
      } else {
        let count = 0;
        for (const r of st.regions) {
          if (!r.verified && validateRegionGeometry(r).valid) {
            act.verifyRegion(r.id);
            count++;
          }
        }
        return { success: true, message: `Verified ${count} valid region(s)` };
      }
    }

    case 'cmd.deleteRegion': {
      const id = String(args.regionId || '');
      if (!st.regions.some(r => r.id === id)) return { success: false, message: `Region ${id} not found` };
      act.deleteRegion(id);
      return { success: true, message: `Deleted region ${id}` };
    }

    case 'cmd.createArtworkLayer': {
      const kind = String(args.kind || 'sample');
      const name = String(args.name || (kind === 'text' ? 'AI Text Callout' : kind === 'vector' ? 'AI Vector Frame' : 'AI Procedural Sample'));
      if (kind === 'text') {
        const id = act.addArtworkLayer({
          name,
          type: 'text',
          groupName: 'AI Control',
          visible: true,
          locked: false,
          url: '',
          filename: 'ai-text',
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
          textContent: String(args.textContent || 'XELIME // STUDIO'),
          fontSize: 82,
          textColor: '#83ded0'
        });
        return { success: true, message: `Created text artwork layer ${id}` };
      } else if (kind === 'vector') {
        const id = act.addArtworkLayer({
          name,
          type: 'vector',
          groupName: 'AI Control',
          visible: true,
          locked: false,
          url: '',
          filename: 'ai-vector',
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
        return { success: true, message: `Created vector artwork layer ${id}` };
      } else {
        const url = createProceduralSampleArtworkDataUrl();
        const id = act.addArtworkLayer({
          name,
          type: 'image',
          groupName: 'AI Control',
          visible: true,
          locked: false,
          url,
          filename: 'Procedural_Print.png',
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
        return { success: true, message: `Created procedural sample artwork layer ${id}` };
      }
    }

    case 'cmd.transformArtwork': {
      const targetId = String(args.layerId || st.selectedArtworkId || st.artworkLayers[0]?.id || '');
      const layer = st.artworkLayers.find(l => l.id === targetId);
      if (!layer) return { success: false, message: 'No artwork layer available to transform' };
      const patch: Partial<ArtworkLayerItem> = {};
      if (args.x !== undefined) patch.x = Math.max(-80, Math.min(80, Number(args.x)));
      if (args.y !== undefined) patch.y = Math.max(-80, Math.min(80, Number(args.y)));
      if (args.scale !== undefined) patch.scale = Math.max(20, Math.min(300, Number(args.scale)));
      if (args.rotation !== undefined) patch.rotation = Math.max(-180, Math.min(180, Number(args.rotation)));
      if (args.opacity !== undefined) patch.opacity = Math.max(0, Math.min(100, Number(args.opacity)));
      if (args.clipToRegions !== undefined) patch.clipToRegions = Boolean(args.clipToRegions);
      act.updateArtworkLayer(layer.id, patch);
      return { success: true, message: `Transformed artwork layer ${layer.id}` };
    }

    case 'cmd.generateAiPrompt': {
      const method = args.method !== undefined ? Number(args.method) : Number(st.aiSettings.activeMethod ?? 2);
      const concept = args.concept ? String(args.concept) : String(st.aiSettings.concept || '');
      const lines = st.regions
        .filter(r => r.outer.length >= 3)
        .map(r => `${r.id} — ${r.name}: ${JSON.stringify(r.outer.map(p => p.map(v => +v.toFixed(4))))}`);
      const generated = `Create flat 2D textile artwork for ${String(st.aiSettings.product || st.projectName)} (${st.surface}).\nDIRECTION: ${concept}\nREGIONS:\n${lines.join('\n')}`;
      act.setAiSettings({ activeMethod: method, concept, positivePrompt: generated });
      return { success: true, message: `Generated geometry-aware AI prompt (Method 0${method + 1})` };
    }

    case 'cmd.exportMaskPng': {
      const selectedOnly = Boolean(args.selectedOnly);
      const c = await renderMaskCanvas(st.regions, st.width, st.height, selectedOnly ? st.selectedRegionId : null);
      await exportCanvasAsPng(c, selectedOnly && st.selectedRegionId ? `mask_${st.selectedRegionId}.png` : 'mask_all_regions.png');
      return { success: true, message: selectedOnly ? `Exported PNG mask for ${st.selectedRegionId}` : 'Exported PNG mask for all regions' };
    }

    case 'cmd.exportSvg': {
      const svg = buildBoundarySvgString(st.regions, st.width, st.height);
      downloadText(svg, `${st.projectName.replace(/[^a-z0-9_-]+/gi, '_')}_boundaries.svg`, 'image/svg+xml');
      return { success: true, message: 'Exported SVG boundary map' };
    }

    case 'cmd.exportPng': {
      if (!st.artworkLayers.some(l => l.visible)) {
        return { success: false, message: 'No visible artwork layers to export' };
      }
      const c = await renderMaskedArtworkCanvas(st.regions, st.artworkLayers, st.width, st.height);
      await exportCanvasAsPng(c, `${st.projectName.replace(/[^a-z0-9_-]+/gi, '_')}_masked_artwork.png`);
      return { success: true, message: 'Exported masked artwork PNG' };
    }

    case 'cmd.exportGarmentPackage': {
      await exportSlateGarmentPackage({
        projectName: st.projectName,
        surface: st.surface,
        width: st.width,
        height: st.height,
        source: st.source,
        regions: st.regions,
        seams: st.seams as never[],
        artworkLayers: st.artworkLayers,
        patternSettings: st.patternSettings as never,
        simulationSettings: st.simulationSettings as never,
        productionSettings: st.productionSettings as never,
        aiSettings: st.aiSettings as never
      });
      return { success: true, message: 'Exported .slategarment ZIP package' };
    }

    case 'cmd.saveProject': {
      await act.saveToLocalLibrary();
      return { success: true, message: 'Saved project snapshot to IndexedDB library' };
    }

    case 'cmd.undo': {
      if (st.historyCount === 0) return { success: false, message: 'Nothing to undo' };
      act.undo();
      return { success: true, message: 'Executed undo' };
    }

    case 'cmd.redo': {
      if (st.futureCount === 0) return { success: false, message: 'Nothing to redo' };
      act.redo();
      return { success: true, message: 'Executed redo' };
    }

    default:
      return { success: false, message: `Unregistered native command: ${commandId}` };
  }
}
