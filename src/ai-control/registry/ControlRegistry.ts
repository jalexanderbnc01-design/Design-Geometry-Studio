import { RegisteredControlDescriptor } from '../../contracts/aiControlContracts';
import { CONTROL_REGISTRY } from '../../contracts/controls';
import { WorkspaceId } from '../../types/dgs';
import { AppBridgeContext } from '../../application-bridge/CommandBridge';

export interface LiveControlDescriptor extends RegisteredControlDescriptor {
  currentValue: unknown;
  enabled: boolean;
}

const GLOBAL_AND_WORKSPACE_CONTROLS: RegisteredControlDescriptor[] = [
  // Global Header & Project Controls
  {
    controlId: 'global.aiControlToggle',
    testId: 'btn-toggle-ai-control',
    accessibleName: 'Toggle AI Control Panel',
    workspace: 'global',
    controlType: 'button',
    description: 'Open or hide the collapsible AI UI Control Panel.',
    supportedOperations: ['click'],
    associatedEngine: 'ai-control',
    associatedCommand: 'cmd.inspectState'
  },
  {
    controlId: 'global.undo',
    testId: 'btn-undo',
    accessibleName: 'Undo last operation',
    workspace: 'global',
    controlType: 'button',
    description: 'Revert the previous geometry or artwork change.',
    supportedOperations: ['click'],
    associatedEngine: 'native-project',
    associatedCommand: 'cmd.undo'
  },
  {
    controlId: 'global.redo',
    testId: 'btn-redo',
    accessibleName: 'Redo undone operation',
    workspace: 'global',
    controlType: 'button',
    description: 'Reapply the last undone geometry or artwork change.',
    supportedOperations: ['click'],
    associatedEngine: 'native-project',
    associatedCommand: 'cmd.redo'
  },
  {
    controlId: 'global.newProject',
    testId: 'btn-new-project',
    accessibleName: 'New blank project',
    workspace: 'global',
    controlType: 'button',
    description: 'Create a fresh empty garment template project.',
    supportedOperations: ['click'],
    associatedEngine: 'native-project'
  },
  {
    controlId: 'global.saveProject',
    testId: 'btn-save-project',
    accessibleName: 'Save project snapshot',
    workspace: 'global',
    controlType: 'button',
    description: 'Save project snapshot to local IndexedDB storage.',
    supportedOperations: ['click'],
    associatedEngine: 'native-project',
    associatedCommand: 'cmd.saveProject'
  },
  {
    controlId: 'global.openProject',
    testId: 'btn-open-project',
    accessibleName: 'Open saved project',
    workspace: 'global',
    controlType: 'button',
    description: 'Open saved IndexedDB snapshots or import JSON project file.',
    supportedOperations: ['click'],
    associatedEngine: 'native-project'
  },
  {
    controlId: 'global.exportJson',
    testId: 'btn-export-json',
    accessibleName: 'Download project JSON',
    workspace: 'global',
    controlType: 'button',
    description: 'Download full shared project state as JSON.',
    supportedOperations: ['click'],
    associatedEngine: 'native-project'
  },
  {
    controlId: 'global.engineManager',
    testId: 'btn-engine-manager',
    accessibleName: 'Open Engineering Engine Manager',
    workspace: 'global',
    controlType: 'button',
    description: 'Inspect native engines and optional external engineering engine bridges.',
    supportedOperations: ['click'],
    associatedEngine: 'engine-manager'
  },

  // Workspace Navigation Tabs (01–11)
  ...(
    [
      ['import', '01 Template Studio'],
      ['geometry', '02 Geometry Studio'],
      ['vector', '03 Vector Studio'],
      ['pattern', '04 Pattern Studio'],
      ['artwork', '05 Artwork Studio'],
      ['ai-design', '06 AI Design Studio'],
      ['studio-3d', '07 3D Studio'],
      ['sewing', '08 Sewing Studio'],
      ['simulation', '09 Simulation Studio'],
      ['blender', '10 Blender Bridge'],
      ['production', '11 Production Studio']
    ] as [WorkspaceId, string][]
  ).map(([id, name]) => ({
    controlId: `nav.${id}`,
    testId: `nav-step-${id}`,
    accessibleName: `Switch to ${name}`,
    workspace: 'global' as const,
    controlType: 'tab' as const,
    description: `Activate workspace ${name}.`,
    supportedOperations: ['click'],
    associatedEngine: 'workspace-router',
    associatedCommand: 'cmd.switchWorkspace'
  })),

  // Left Sidebar Project Hierarchy & Regions
  {
    controlId: 'sidebar.projectName',
    testId: 'input-project-name',
    accessibleName: 'Project name',
    workspace: 'global',
    controlType: 'text',
    description: 'Edit the garment project title.',
    supportedOperations: ['fill', 'read'],
    associatedEngine: 'native-project'
  },
  ...(['Front', 'Back', 'Left', 'Right', 'Other'] as const).map(s => ({
    controlId: `sidebar.surface.${s.toLowerCase()}`,
    testId: `surface-btn-${s}`,
    accessibleName: `Select ${s} surface`,
    workspace: 'global' as const,
    controlType: 'button' as const,
    description: `Switch active garment surface to ${s}.`,
    supportedOperations: ['click'],
    associatedEngine: 'native-project',
    associatedCommand: 'cmd.switchSurface'
  })),
  {
    controlId: 'sidebar.importTemplate',
    testId: 'btn-import-template',
    accessibleName: 'Import template or SVG file',
    workspace: 'import',
    controlType: 'button',
    description: 'Upload a raster image or SVG template file.',
    supportedOperations: ['click', 'upload'],
    associatedEngine: 'native-canvas'
  },
  {
    controlId: 'sidebar.detectRegions',
    testId: 'btn-detect-regions',
    accessibleName: 'Detect template regions',
    workspace: 'import',
    controlType: 'button',
    description: 'Run Canvas 2D threshold & connected component contour detection.',
    supportedOperations: ['click'],
    associatedEngine: 'native-canvas',
    associatedCommand: 'cmd.scanGeometry'
  },
  {
    controlId: 'sidebar.readSvg',
    testId: 'btn-read-svg',
    accessibleName: 'Read SVG paths',
    workspace: 'import',
    controlType: 'button',
    description: 'Sample closed SVG paths from the loaded SVG template.',
    supportedOperations: ['click'],
    associatedEngine: 'native-svg',
    associatedCommand: 'cmd.extractSvgPaths'
  },
  {
    controlId: 'sidebar.addRegion',
    testId: 'btn-add-region',
    accessibleName: 'Add manual region',
    workspace: 'geometry',
    controlType: 'button',
    description: 'Append a new rectangular manual region polygon.',
    supportedOperations: ['click'],
    associatedEngine: 'native-svg'
  },

  // Layer visibility toggles
  {
    controlId: 'layers.showImage',
    testId: 'toggle-show-image',
    accessibleName: 'Toggle source template visibility',
    workspace: 'global',
    controlType: 'checkbox',
    description: 'Show or hide the base template image.',
    supportedOperations: ['click', 'toggle'],
    associatedEngine: 'native-canvas'
  },
  {
    controlId: 'layers.showOuter',
    testId: 'toggle-show-outer',
    accessibleName: 'Toggle outer contour visibility',
    workspace: 'global',
    controlType: 'checkbox',
    description: 'Show or hide outer region boundary paths.',
    supportedOperations: ['click', 'toggle'],
    associatedEngine: 'native-svg'
  },
  {
    controlId: 'layers.showGrid',
    testId: 'toggle-show-grid',
    accessibleName: 'Toggle coordinate grid',
    workspace: 'global',
    controlType: 'checkbox',
    description: 'Show or hide the normalized 10x10 coordinate grid.',
    supportedOperations: ['click', 'toggle'],
    associatedEngine: 'native-svg'
  },
  {
    controlId: 'layers.showArt',
    testId: 'toggle-show-art',
    accessibleName: 'Toggle artwork preview layer',
    workspace: 'global',
    controlType: 'checkbox',
    description: 'Show or hide clipped artwork layers in viewport.',
    supportedOperations: ['click', 'toggle'],
    associatedEngine: 'native-canvas'
  },

  // Viewport Controls
  ...(['single', 'dual', 'quad'] as const).map(l => ({
    controlId: `viewport.layout.${l}`,
    testId: `viewport-layout-${l}`,
    accessibleName: `${l} viewport layout`,
    workspace: 'global' as const,
    controlType: 'button' as const,
    description: `Switch viewport arrangement to ${l}.`,
    supportedOperations: ['click'],
    associatedEngine: 'viewport-system',
    associatedCommand: 'cmd.setViewportLayout'
  })),
  {
    controlId: 'viewport.expandCanvas',
    testId: 'btn-expand-canvas',
    accessibleName: 'Expand or restore canvas workspace',
    workspace: 'global',
    controlType: 'button',
    description: 'Collapse sidebars to maximize CAD viewport.',
    supportedOperations: ['click'],
    associatedEngine: 'viewport-system'
  },
  {
    controlId: 'viewport.zoomIn',
    testId: 'btn-zoom-in',
    accessibleName: 'Zoom in canvas',
    workspace: 'global',
    controlType: 'button',
    description: 'Increase viewport zoom magnification by 20%.',
    supportedOperations: ['click'],
    associatedEngine: 'viewport-system'
  },
  {
    controlId: 'viewport.zoomOut',
    testId: 'btn-zoom-out',
    accessibleName: 'Zoom out canvas',
    workspace: 'global',
    controlType: 'button',
    description: 'Decrease viewport zoom magnification by 20%.',
    supportedOperations: ['click'],
    associatedEngine: 'viewport-system'
  },
  {
    controlId: 'viewport.zoomFit',
    testId: 'btn-zoom-fit',
    accessibleName: 'Reset viewport zoom and pan',
    workspace: 'global',
    controlType: 'button',
    description: 'Reset zoom to 100% and pan to origin.',
    supportedOperations: ['click'],
    associatedEngine: 'viewport-system'
  },
  {
    controlId: 'viewport.mode0',
    testId: 'select-viewport-mode-0',
    accessibleName: 'Primary viewport display mode',
    workspace: 'global',
    controlType: 'select',
    description: 'Change viewport #1 rendering mode (template, geometry, vector, artwork, pattern, uv, spatial-3d, mask, controlnet).',
    supportedOperations: ['select', 'read'],
    associatedEngine: 'viewport-system',
    associatedCommand: 'cmd.setViewportLayout'
  },
  {
    controlId: 'viewport.tool.select',
    testId: 'tool-btn-select',
    accessibleName: 'Select tool',
    workspace: 'geometry',
    controlType: 'button',
    description: 'Activate region selection cursor.',
    supportedOperations: ['click'],
    associatedEngine: 'native-svg'
  },
  {
    controlId: 'viewport.tool.directSelect',
    testId: 'tool-btn-direct-select',
    accessibleName: 'Direct vertex edit tool',
    workspace: 'geometry',
    controlType: 'button',
    description: 'Activate direct anchor vertex dragging.',
    supportedOperations: ['click'],
    associatedEngine: 'native-svg'
  },
  {
    controlId: 'viewport.tool.pen',
    testId: 'tool-btn-pen',
    accessibleName: 'Pen polygon tool',
    workspace: 'geometry',
    controlType: 'button',
    description: 'Draw a new closed polygon region on the canvas.',
    supportedOperations: ['click'],
    associatedEngine: 'native-svg'
  },
  {
    controlId: 'viewport.tool.measure',
    testId: 'tool-btn-measure',
    accessibleName: 'Measure distance tool',
    workspace: 'geometry',
    controlType: 'button',
    description: 'Measure distance in mm/px between two points on canvas.',
    supportedOperations: ['click'],
    associatedEngine: 'native-svg'
  },

  // Geometry Studio Actions
  {
    controlId: 'geo.verifyRegion',
    testId: 'btn-verify-region',
    accessibleName: 'Verify selected region boundary',
    workspace: 'geometry',
    controlType: 'button',
    description: 'Mark the selected region boundary as topology-verified.',
    supportedOperations: ['click'],
    associatedEngine: 'native-svg',
    associatedCommand: 'cmd.verifyBoundary'
  },
  {
    controlId: 'geo.deleteRegion',
    testId: 'btn-delete-region',
    accessibleName: 'Delete selected region',
    workspace: 'geometry',
    controlType: 'button',
    description: 'Destructively delete the selected region.',
    supportedOperations: ['click'],
    associatedEngine: 'native-svg',
    associatedCommand: 'cmd.deleteRegion'
  },

  // Artwork Studio Actions
  {
    controlId: 'art.samplePrint',
    testId: 'btn-artwork-sample',
    accessibleName: 'Add procedural sample artwork',
    workspace: 'artwork',
    controlType: 'button',
    description: 'Generate and insert a procedural geometric sample artwork layer.',
    supportedOperations: ['click'],
    associatedEngine: 'native-canvas',
    associatedCommand: 'cmd.createArtworkLayer'
  },
  {
    controlId: 'art.addText',
    testId: 'btn-artwork-text',
    accessibleName: 'Add vector typography layer',
    workspace: 'artwork',
    controlType: 'button',
    description: 'Insert an editable text callout artwork layer.',
    supportedOperations: ['click'],
    associatedEngine: 'native-svg',
    associatedCommand: 'cmd.createArtworkLayer'
  },
  {
    controlId: 'art.exportClipped',
    testId: 'btn-export-clipped-artwork',
    accessibleName: 'Export Clipped Artwork PNG',
    workspace: 'artwork',
    controlType: 'button',
    description: 'Export visible artwork layers clipped inside closed region polygons.',
    supportedOperations: ['click'],
    associatedEngine: 'native-canvas',
    associatedCommand: 'cmd.exportPng'
  },

  // Production Studio Exports
  {
    controlId: 'prod.exportPrimary',
    testId: 'btn-export-primary',
    accessibleName: 'Run primary manufacturing export',
    workspace: 'production',
    controlType: 'button',
    description: 'Execute primary export using selected Production format.',
    supportedOperations: ['click'],
    associatedEngine: 'export-service',
    associatedCommand: 'cmd.exportGarmentPackage'
  },
  {
    controlId: 'prod.exportSvg',
    testId: 'btn-export-svg',
    accessibleName: 'Export SVG boundary map',
    workspace: 'production',
    controlType: 'button',
    description: 'Download vector SVG boundaries for all regions.',
    supportedOperations: ['click'],
    associatedEngine: 'native-svg',
    associatedCommand: 'cmd.exportSvg'
  },
  {
    controlId: 'prod.exportMaskAll',
    testId: 'btn-export-mask-all',
    accessibleName: 'Export PNG mask all regions',
    workspace: 'production',
    controlType: 'button',
    description: 'Download black/white PNG segmentation mask of all regions.',
    supportedOperations: ['click'],
    associatedEngine: 'native-canvas',
    associatedCommand: 'cmd.exportMaskPng'
  }
];

function mapSpecToDescriptor(spec: (typeof CONTROL_REGISTRY)[number]): RegisteredControlDescriptor {
  const controlType =
    spec.type === 'number'
      ? 'slider'
      : spec.type === 'boolean'
      ? 'checkbox'
      : spec.type === 'enum'
      ? 'select'
      : spec.type === 'action'
      ? 'button'
      : 'text';

  return {
    controlId: spec.id,
    testId: `ctrl-${spec.id}`,
    accessibleName: spec.label,
    workspace: spec.workspace,
    controlType,
    description: `${spec.engineOperation}${spec.requirementNote ? ' — ' + spec.requirementNote : ''}`,
    supportedOperations:
      controlType === 'button' ? ['click'] : controlType === 'checkbox' ? ['toggle', 'read'] : ['set', 'read'],
    validRange:
      spec.min !== undefined && spec.max !== undefined
        ? `${spec.min}..${spec.max}${spec.unit || ''}`
        : spec.options
        ? spec.options.map(o => o.value).join(' | ')
        : undefined,
    associatedEngine: spec.engineId,
    associatedCommand:
      spec.id.startsWith('tpl.') ? 'cmd.scanGeometry' : spec.id.startsWith('pat.') ? 'cmd.verifyBoundary' : undefined
  };
}

export const FULL_CONTROL_REGISTRY: RegisteredControlDescriptor[] = [
  ...GLOBAL_AND_WORKSPACE_CONTROLS,
  ...CONTROL_REGISTRY.map(mapSpecToDescriptor)
];

function readStatePath(state: ReturnType<AppBridgeContext['getState']>, statePath: string): unknown {
  const record = state as unknown as Record<string, unknown>;
  const parts = statePath.split('.');
  let cur: unknown = record;
  for (const part of parts) {
    if (part.includes('[]') || cur === null || cur === undefined || typeof cur !== 'object') {
      return undefined;
    }
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur;
}

export function listLiveControls(
  bridge?: AppBridgeContext | null,
  workspaceFilter?: WorkspaceId | 'global' | 'all'
): LiveControlDescriptor[] {
  const state = bridge ? bridge.getState() : null;
  const specMap = new Map(CONTROL_REGISTRY.map(s => [s.id, s]));

  return FULL_CONTROL_REGISTRY.filter(
    c => !workspaceFilter || workspaceFilter === 'all' || c.workspace === workspaceFilter
  ).map(c => {
    let currentValue: unknown = undefined;
    let enabled = true;

    const spec = specMap.get(c.controlId);
    if (spec) {
      if (spec.implementationStatus === 'external-required') {
        enabled = false;
      }
      if (state && spec.statePath) {
        currentValue = readStatePath(state, spec.statePath);
      }
    } else if (state) {
      if (c.controlId === 'sidebar.projectName') currentValue = state.projectName;
      else if (c.controlId === 'global.undo') enabled = state.historyCount > 0;
      else if (c.controlId === 'global.redo') enabled = state.futureCount > 0;
      else if (c.controlId === 'viewport.mode0') currentValue = state.viewportModes[0];
      else if (c.controlId === 'geo.verifyRegion' || c.controlId === 'geo.deleteRegion') {
        enabled = Boolean(state.selectedRegionId);
        currentValue = state.selectedRegionId;
      } else if (c.controlId === 'sidebar.readSvg') {
        enabled = Boolean(state.source && state.source.includes('svg'));
      }
    }

    return {
      ...c,
      currentValue,
      enabled
    };
  });
}

export function searchControls(
  query: string,
  bridge?: AppBridgeContext | null,
  workspaceFilter?: WorkspaceId | 'global' | 'all'
): LiveControlDescriptor[] {
  const q = query.trim().toLowerCase();
  const all = listLiveControls(bridge, workspaceFilter);
  if (!q) return all;
  return all.filter(
    c =>
      c.controlId.toLowerCase().includes(q) ||
      c.testId.toLowerCase().includes(q) ||
      c.accessibleName.toLowerCase().includes(q) ||
      c.description.toLowerCase().includes(q) ||
      c.associatedEngine.toLowerCase().includes(q) ||
      (c.associatedCommand && c.associatedCommand.toLowerCase().includes(q))
  );
}

export interface DomAuditResult {
  totalRegisteredControls: number;
  mountedTestIds: number;
  missingInteractiveNames: { tag: string; text: string }[];
  verifiedSelectors: string[];
}

export function auditDomAccessibility(): DomAuditResult {
  if (typeof document === 'undefined') {
    return {
      totalRegisteredControls: FULL_CONTROL_REGISTRY.length,
      mountedTestIds: 0,
      missingInteractiveNames: [],
      verifiedSelectors: []
    };
  }
  const verifiedSelectors: string[] = [];
  for (const ctrl of FULL_CONTROL_REGISTRY) {
    if (document.querySelector(`[data-testid="${ctrl.testId}"]`)) {
      verifiedSelectors.push(ctrl.testId);
    }
  }
  const interactive = Array.from(document.querySelectorAll('button, input, select, textarea'));
  const missingInteractiveNames: { tag: string; text: string }[] = [];
  for (const el of interactive) {
    const htmlEl = el as HTMLElement;
    if (htmlEl.hasAttribute('hidden')) continue;
    const aria = el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent?.trim() || '';
    if (!aria && !el.getAttribute('placeholder')) {
      missingInteractiveNames.push({
        tag: el.tagName.toLowerCase(),
        text: el.getAttribute('data-testid') || el.className.slice(0, 32)
      });
    }
  }
  return {
    totalRegisteredControls: FULL_CONTROL_REGISTRY.length,
    mountedTestIds: verifiedSelectors.length,
    missingInteractiveNames: missingInteractiveNames.slice(0, 15),
    verifiedSelectors
  };
}
