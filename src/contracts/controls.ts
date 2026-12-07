import { WorkspaceId } from '../types/dgs';

export type ControlDataType = 'number' | 'boolean' | 'enum' | 'string' | 'color' | 'action';

export interface ControlOption {
  label: string;
  value: string;
}

export interface ControlSpec<T = unknown> {
  id: string;
  label: string;
  workspace: WorkspaceId;
  type: ControlDataType;
  defaultValue: T;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  options?: ControlOption[];
  statePath: string;
  engineId: string;
  engineOperation: string;
  implementationStatus: 'native' | 'external-required';
  requirementNote?: string;
}

export const CONTROL_REGISTRY: ControlSpec[] = [
  // TEMPLATE STUDIO
  {
    id: 'tpl.brightness',
    label: 'Brightness',
    workspace: 'import',
    type: 'number',
    defaultValue: 0,
    min: -100,
    max: 100,
    step: 1,
    statePath: 'templateProcessing.brightness',
    engineId: 'native-canvas',
    engineOperation: 'canvas2d.brightnessContrast',
    implementationStatus: 'native'
  },
  {
    id: 'tpl.contrast',
    label: 'Contrast',
    workspace: 'import',
    type: 'number',
    defaultValue: 0,
    min: -100,
    max: 100,
    step: 1,
    statePath: 'templateProcessing.contrast',
    engineId: 'native-canvas',
    engineOperation: 'canvas2d.brightnessContrast',
    implementationStatus: 'native'
  },
  {
    id: 'tpl.grayscale',
    label: 'Grayscale Conversion',
    workspace: 'import',
    type: 'boolean',
    defaultValue: false,
    statePath: 'templateProcessing.grayscale',
    engineId: 'native-canvas',
    engineOperation: 'canvas2d.lumaGrayscale',
    implementationStatus: 'native'
  },
  {
    id: 'tpl.binaryThreshold',
    label: 'Binary Threshold',
    workspace: 'import',
    type: 'number',
    defaultValue: 185,
    min: 0,
    max: 255,
    step: 1,
    statePath: 'templateProcessing.binaryThreshold',
    engineId: 'native-canvas',
    engineOperation: 'canvas2d.binaryThreshold',
    implementationStatus: 'native'
  },
  {
    id: 'tpl.adaptiveThreshold',
    label: 'Adaptive Threshold',
    workspace: 'import',
    type: 'boolean',
    defaultValue: false,
    statePath: 'templateProcessing.adaptiveThreshold',
    engineId: 'native-canvas',
    engineOperation: 'canvas2d.localMeanThreshold',
    implementationStatus: 'native'
  },
  {
    id: 'tpl.cannyLow',
    label: 'Edge Low Threshold',
    workspace: 'import',
    type: 'number',
    defaultValue: 60,
    min: 0,
    max: 255,
    step: 1,
    statePath: 'templateProcessing.cannyLow',
    engineId: 'native-canvas',
    engineOperation: 'canvas2d.sobelHysteresis',
    implementationStatus: 'native'
  },
  {
    id: 'tpl.cannyHigh',
    label: 'Edge High Threshold',
    workspace: 'import',
    type: 'number',
    defaultValue: 150,
    min: 0,
    max: 255,
    step: 1,
    statePath: 'templateProcessing.cannyHigh',
    engineId: 'native-canvas',
    engineOperation: 'canvas2d.sobelHysteresis',
    implementationStatus: 'native'
  },
  {
    id: 'tpl.blurRadius',
    label: 'Gaussian Blur',
    workspace: 'import',
    type: 'number',
    defaultValue: 0,
    min: 0,
    max: 8,
    step: 1,
    unit: 'px',
    statePath: 'templateProcessing.blurRadius',
    engineId: 'native-canvas',
    engineOperation: 'canvas2d.boxBlur',
    implementationStatus: 'native'
  },
  {
    id: 'tpl.noiseReduction',
    label: 'Noise Reduction',
    workspace: 'import',
    type: 'number',
    defaultValue: 0,
    min: 0,
    max: 4,
    step: 1,
    statePath: 'templateProcessing.noiseReduction',
    engineId: 'native-canvas',
    engineOperation: 'canvas2d.medianFilter',
    implementationStatus: 'native'
  },
  {
    id: 'tpl.erodeIterations',
    label: 'Erosion Passes',
    workspace: 'import',
    type: 'number',
    defaultValue: 0,
    min: 0,
    max: 4,
    step: 1,
    statePath: 'templateProcessing.erodeIterations',
    engineId: 'native-canvas',
    engineOperation: 'canvas2d.morphErode',
    implementationStatus: 'native'
  },
  {
    id: 'tpl.dilateIterations',
    label: 'Dilation Passes',
    workspace: 'import',
    type: 'number',
    defaultValue: 0,
    min: 0,
    max: 4,
    step: 1,
    statePath: 'templateProcessing.dilateIterations',
    engineId: 'native-canvas',
    engineOperation: 'canvas2d.morphDilate',
    implementationStatus: 'native'
  },
  {
    id: 'tpl.minContourArea',
    label: 'Min Contour Area',
    workspace: 'import',
    type: 'number',
    defaultValue: 0.015,
    min: 0.002,
    max: 0.25,
    step: 0.002,
    statePath: 'templateProcessing.minContourArea',
    engineId: 'native-canvas',
    engineOperation: 'canvas2d.connectedComponentFilter',
    implementationStatus: 'native'
  },
  {
    id: 'tpl.approxEpsilon',
    label: 'Contour Approx Epsilon',
    workspace: 'import',
    type: 'number',
    defaultValue: 0.006,
    min: 0.001,
    max: 0.03,
    step: 0.001,
    statePath: 'templateProcessing.approxEpsilon',
    engineId: 'native-svg',
    engineOperation: 'geometry.douglasPeucker',
    implementationStatus: 'native'
  },
  {
    id: 'tpl.sam2Segment',
    label: 'SAM 2 Zero-Shot Segmentation',
    workspace: 'import',
    type: 'action',
    defaultValue: false,
    statePath: 'regions',
    engineId: 'sam2',
    engineOperation: 'sam2.segmentPrompt',
    implementationStatus: 'external-required',
    requirementNote: 'Requires SAM 2 Remote Bridge (PyTorch / SAM2 endpoint offline).'
  },

  // GEOMETRY STUDIO
  {
    id: 'geo.offsetDistance',
    label: 'Offset Distance',
    workspace: 'geometry',
    type: 'number',
    defaultValue: 16,
    min: -120,
    max: 120,
    step: 2,
    unit: 'px',
    statePath: 'geometrySettings.offsetDistancePx',
    engineId: 'native-svg',
    engineOperation: 'geometry.offsetPolygon',
    implementationStatus: 'native'
  },
  {
    id: 'geo.snapToGrid',
    label: 'Snap to Grid',
    workspace: 'geometry',
    type: 'boolean',
    defaultValue: false,
    statePath: 'geometrySettings.snapToGrid',
    engineId: 'native-svg',
    engineOperation: 'geometry.snapPoint',
    implementationStatus: 'native'
  },
  {
    id: 'geo.booleanExact',
    label: 'Paper.js Boolean Solver',
    workspace: 'geometry',
    type: 'action',
    defaultValue: false,
    statePath: 'regions',
    engineId: 'paperjs',
    engineOperation: 'paperjs.booleanCombine',
    implementationStatus: 'native',
    requirementNote: 'Uses native Sutherland-Hodgman / polygon boolean helper; install Paper.js for cubic spline booleans.'
  },

  // VECTOR STUDIO
  {
    id: 'vec.mode',
    label: 'Tracing Mode',
    workspace: 'vector',
    type: 'enum',
    defaultValue: 'monochrome',
    options: [
      { label: 'Monochrome Silhouette', value: 'monochrome' },
      { label: 'Quantized Color', value: 'color' }
    ],
    statePath: 'vectorSettings.mode',
    engineId: 'native-canvas',
    engineOperation: 'vector.traceRaster',
    implementationStatus: 'native'
  },
  {
    id: 'vec.colorPrecision',
    label: 'Color Precision',
    workspace: 'vector',
    type: 'number',
    defaultValue: 4,
    min: 1,
    max: 8,
    step: 1,
    statePath: 'vectorSettings.colorPrecision',
    engineId: 'native-canvas',
    engineOperation: 'vector.quantizeColors',
    implementationStatus: 'native'
  },
  {
    id: 'vec.gradientStep',
    label: 'Gradient Handling',
    workspace: 'vector',
    type: 'number',
    defaultValue: 24,
    min: 4,
    max: 128,
    step: 4,
    statePath: 'vectorSettings.gradientStep',
    engineId: 'native-canvas',
    engineOperation: 'vector.gradientMerge',
    implementationStatus: 'native'
  },
  {
    id: 'vec.cornerThreshold',
    label: 'Corner Threshold',
    workspace: 'vector',
    type: 'number',
    defaultValue: 60,
    min: 15,
    max: 165,
    step: 5,
    unit: '°',
    statePath: 'vectorSettings.cornerThreshold',
    engineId: 'native-svg',
    engineOperation: 'vector.detectCorners',
    implementationStatus: 'native'
  },
  {
    id: 'vec.curveFitting',
    label: 'Curve Fitting',
    workspace: 'vector',
    type: 'enum',
    defaultValue: 'spline',
    options: [
      { label: 'Cubic Spline', value: 'spline' },
      { label: 'Polygon', value: 'polygon' },
      { label: 'Pixel Steps', value: 'pixel' }
    ],
    statePath: 'vectorSettings.curveFitting',
    engineId: 'native-svg',
    engineOperation: 'vector.fitCurves',
    implementationStatus: 'native'
  },
  {
    id: 'vec.pathPrecision',
    label: 'Path Precision',
    workspace: 'vector',
    type: 'number',
    defaultValue: 4,
    min: 1,
    max: 6,
    step: 1,
    unit: 'dec',
    statePath: 'vectorSettings.pathPrecision',
    engineId: 'native-svg',
    engineOperation: 'vector.formatPrecision',
    implementationStatus: 'native'
  },
  {
    id: 'vec.filterSpeckle',
    label: 'Noise Filtering',
    workspace: 'vector',
    type: 'number',
    defaultValue: 8,
    min: 0,
    max: 64,
    step: 2,
    unit: 'px',
    statePath: 'vectorSettings.filterSpeckle',
    engineId: 'native-canvas',
    engineOperation: 'vector.filterSpeckle',
    implementationStatus: 'native'
  },
  {
    id: 'vec.splineSmoothing',
    label: 'Spline Smoothing',
    workspace: 'vector',
    type: 'number',
    defaultValue: 45,
    min: 0,
    max: 100,
    step: 5,
    unit: '%',
    statePath: 'vectorSettings.splineSmoothing',
    engineId: 'native-svg',
    engineOperation: 'vector.smoothSpline',
    implementationStatus: 'native'
  },
  {
    id: 'vec.minRegionSize',
    label: 'Minimum Region Size',
    workspace: 'vector',
    type: 'number',
    defaultValue: 1.5,
    min: 0.2,
    max: 15,
    step: 0.2,
    unit: '%',
    statePath: 'vectorSettings.minRegionSize',
    engineId: 'native-canvas',
    engineOperation: 'vector.areaThreshold',
    implementationStatus: 'native'
  },
  {
    id: 'vec.nodeReduction',
    label: 'Node Reduction',
    workspace: 'vector',
    type: 'number',
    defaultValue: 25,
    min: 0,
    max: 90,
    step: 5,
    unit: '%',
    statePath: 'vectorSettings.nodeReduction',
    engineId: 'native-svg',
    engineOperation: 'vector.reduceNodes',
    implementationStatus: 'native'
  },
  {
    id: 'vec.vtracerWasm',
    label: 'Run VTracer WASM Pipeline',
    workspace: 'vector',
    type: 'action',
    defaultValue: false,
    statePath: 'svgSource',
    engineId: 'vtracer',
    engineOperation: 'vtracer.traceWasm',
    implementationStatus: 'external-required',
    requirementNote: 'Requires VTracer WASM package; use native SVG tracer for local polygon/spline paths.'
  },

  // PATTERN STUDIO
  {
    id: 'pat.grain',
    label: 'Grain Direction',
    workspace: 'pattern',
    type: 'number',
    defaultValue: 90,
    min: 0,
    max: 359,
    step: 1,
    unit: '°',
    statePath: 'regions[].pattern.grain',
    engineId: 'native-svg',
    engineOperation: 'pattern.setGrainAngle',
    implementationStatus: 'native'
  },
  {
    id: 'pat.allowance',
    label: 'Seam Allowance',
    workspace: 'pattern',
    type: 'number',
    defaultValue: 10,
    min: 0,
    max: 50,
    step: 1,
    unit: 'mm',
    statePath: 'regions[].pattern.allowance',
    engineId: 'native-svg',
    engineOperation: 'pattern.offsetAllowance',
    implementationStatus: 'native'
  },
  {
    id: 'pat.freesewingDraft',
    label: 'FreeSewing Parametric Draft',
    workspace: 'pattern',
    type: 'action',
    defaultValue: false,
    statePath: 'regions',
    engineId: 'freesewing',
    engineOperation: 'freesewing.draftPattern',
    implementationStatus: 'external-required',
    requirementNote: 'Requires @freesewing/core client plugin to auto-draft parametric garment blocks.'
  },

  // AI DESIGN STUDIO
  {
    id: 'ai.executeComfy',
    label: 'Run ComfyUI Generation',
    workspace: 'ai-design',
    type: 'action',
    defaultValue: false,
    statePath: 'artworkLayers',
    engineId: 'comfyui',
    engineOperation: 'comfyui.queuePrompt',
    implementationStatus: 'external-required',
    requirementNote: 'Requires live ComfyUI WebSocket bridge. Export prompt and reference/mask assets natively.'
  },

  // 3D STUDIO
  {
    id: '3d.xatlasUnwrap',
    label: 'Auto-Unwrap UVs (xatlas)',
    workspace: 'studio-3d',
    type: 'action',
    defaultValue: false,
    statePath: 'regions',
    engineId: 'xatlas',
    engineOperation: 'xatlas.parameterize',
    implementationStatus: 'external-required',
    requirementNote: 'Requires xatlas WASM mesh parameterization engine. Planar UV layout is shown natively.'
  },

  // SEWING STUDIO
  {
    id: 'sew.autoSolve',
    label: 'Slate Stitch Solver',
    workspace: 'sewing',
    type: 'action',
    defaultValue: false,
    statePath: 'seams',
    engineId: 'slate',
    engineOperation: 'slate.solveStitches',
    implementationStatus: 'external-required',
    requirementNote: 'Requires Slate Clothing Studio plugin for automated virtual stitch relaxation.'
  },

  // SIMULATION STUDIO
  {
    id: 'sim.playSolver',
    label: 'Run Cloth Physics Solver',
    workspace: 'simulation',
    type: 'action',
    defaultValue: false,
    statePath: 'simulationSettings.isPlaying',
    engineId: 'blendercloth',
    engineOperation: 'blendercloth.simulate',
    implementationStatus: 'external-required',
    requirementNote: 'Requires Blender Cloth Physics client bridge. Configure and export physical parameters natively.'
  }
];

export function getControlSpec(id: string): ControlSpec | undefined {
  return CONTROL_REGISTRY.find(c => c.id === id);
}
