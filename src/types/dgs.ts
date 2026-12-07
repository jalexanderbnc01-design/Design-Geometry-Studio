export type RegionPoint = [number, number];

export interface BezierHandle {
  cp1?: RegionPoint;
  cp2?: RegionPoint;
}

export interface PatternNotch {
  id: string;
  edgeIndex: number;
  t: number; // 0..1 along edge
  type: 'single' | 'double' | 'v-notch';
}

export interface PatternSpec {
  bodyRegion: string;
  grain: number;
  allowance: number | null;
  pieceCode?: string;
  cutQuantity?: number;
  symmetryMirror?: boolean;
  gradeRule?: string;
}

export interface Region {
  id: string;
  name: string;
  outer: RegionPoint[];
  inner: RegionPoint[];
  outerHandles?: Record<number, BezierHandle>;
  verified: boolean;
  source: string;
  instruction: string;
  pattern?: PatternSpec;
  notches?: PatternNotch[];
}

export type SurfaceId = 'Front' | 'Back' | 'Left' | 'Right' | 'Other';

export interface SurfaceData {
  surface: SurfaceId;
  source: string;
  filename: string;
  svgSource: string;
  width: number;
  height: number;
  regions: Region[];
  physicalW: number;
  physicalH: number;
}

export interface TemplateProcessingSettings {
  brightness: number; // -100 to 100
  contrast: number; // -100 to 100
  grayscale: boolean;
  binaryThreshold: number; // 0 to 255
  adaptiveThreshold: boolean;
  adaptiveBlockSize: number; // odd 3..31
  cannyLow: number; // 0 to 255
  cannyHigh: number; // 0 to 255
  blurRadius: number; // 0 to 10
  noiseReduction: number; // 0 to 5
  erodeIterations: number; // 0 to 5
  dilateIterations: number; // 0 to 5
  minContourArea: number; // % * 100 or 0.001..0.2
  approxEpsilon: number; // 0.001 to 0.03
  previewProcessed: boolean;
  showDetectionPreview: boolean;
  compareSplit: number; // 0..100 split percentage
}

export type GeometryToolId =
  | 'select'
  | 'direct-select'
  | 'pen'
  | 'bezier-pen'
  | 'add-anchor'
  | 'delete-anchor'
  | 'convert-anchor'
  | 'join-paths'
  | 'close-paths'
  | 'offset-paths'
  | 'trim'
  | 'extend'
  | 'union'
  | 'subtract'
  | 'intersect'
  | 'mirror'
  | 'measure'
  | 'snap';

export interface GeometrySettings {
  activeTool: GeometryToolId;
  snapToGrid: boolean;
  snapToVertex: boolean;
  gridSizePx: number;
  offsetDistancePx: number;
  mirrorAxis: 'vertical' | 'horizontal';
  selectedVertexIndex: number | null;
  measureStart: RegionPoint | null;
  measureEnd: RegionPoint | null;
}

export interface VectorTraceSettings {
  mode: 'color' | 'monochrome';
  colorPrecision: number; // 1..8
  gradientStep: number; // 0..255
  cornerThreshold: number; // 10..180 deg
  curveFitting: 'spline' | 'polygon' | 'pixel';
  pathPrecision: number; // 1..8 decimals
  filterSpeckle: number; // 0..64 px
  splineSmoothing: number; // 0..100 %
  minRegionSize: number; // 0.1..15 %
  nodeReduction: number; // 0..100 %
  liveCompare: boolean;
}

export interface BodyMeasurement {
  id: string;
  label: string;
  valueMm: number;
  toleranceMm: number;
  locked: boolean;
}

export interface PatternSettings {
  patternType: 'print' | 'sewing';
  sizeCode: 'XS' | 'S' | 'M' | 'L' | 'XL';
  gradingStepMm: number;
  defaultAllowanceMm: number;
  symmetryMode: 'none' | 'mirror-x' | 'mirror-y';
  showGrainLines: boolean;
  showSeamAllowance: boolean;
  showNotches: boolean;
  showAnnotations: boolean;
  measurements: BodyMeasurement[];
}

export type BlendModeType = 'source-over' | 'multiply' | 'screen' | 'overlay' | 'darken' | 'lighten';

export interface ArtworkLayerItem {
  id: string;
  name: string;
  type: 'image' | 'text' | 'vector';
  groupName: string;
  visible: boolean;
  locked: boolean;
  url: string;
  filename: string;
  width: number;
  height: number;
  fit: 'contain' | 'cover' | 'stretch';
  scale: number;
  x: number;
  y: number;
  rotation: number;
  opacity: number;
  blendMode: BlendModeType;
  clipToRegions: boolean;
  patternRepeat: 'none' | 'tile' | 'mirror-tile';
  brightness: number;
  contrast: number;
  saturation: number;
  hue: number;
  textContent?: string;
  fontSize?: number;
  textColor?: string;
  shapeKind?: 'rect' | 'circle' | 'diamond';
}

export interface AiHistoryEntry {
  id: string;
  timestamp: string;
  method: number;
  model: string;
  seed: number;
  prompt: string;
  status: 'exported-package' | 'prompt-only';
}

export interface AiDesignSettings {
  product: string;
  concept: string;
  symmetry: string;
  activeMethod: number;
  positivePrompt: string;
  negativePrompt: string;
  referenceImageUrl: string;
  referenceFilename: string;
  maskSource: 'all-regions' | 'selected-region' | 'inner-guides';
  controlImageType: 'contour-outline' | 'canny-edges' | 'template-raw';
  model: 'flux-1-dev' | 'sdxl-base-1.0' | 'sd15-controlnet';
  seed: number;
  steps: number;
  cfgScale: number;
  denoiseStrength: number;
  controlNetWeight: number;
  conditioningStart: number;
  conditioningEnd: number;
  outputWidth: number;
  outputHeight: number;
  batchSize: number;
  history: AiHistoryEntry[];
}

export interface Studio3DSettings {
  selectedPanelIds: string[];
  transformMode: 'translate' | 'rotate' | 'scale';
  showGizmos: boolean;
  projection: 'perspective' | 'orthographic';
  cameraPreset: 'free' | 'front' | 'back' | 'left' | 'right' | 'top';
  shadingMode: 'solid' | 'wireframe' | 'material' | 'uv';
  yaw: number;
  pitch: number;
  explode: number;
  lightIntensity: number;
  lightAzimuth: number;
  ambientStrength: number;
  materialRoughness: number;
  baseColor: string;
  textureSource: 'none' | 'artwork' | 'template';
  panelOffsets: Record<string, { x: number; y: number; z: number; rotY: number; scale: number }>;
}

export interface SeamPair {
  id: string;
  groupName: string;
  a: { panel: string; edge: number };
  b: { panel: string; edge: number };
  direction: 'forward' | 'reverse';
  seamType: 'plain' | 'flatlock' | 'overlock';
  allowanceMm: number;
}

export interface SewingSettings {
  selectedEdge: { panel: string; edge: number } | null;
  pendingPartnerEdge: { panel: string; edge: number } | null;
  showSeamLines: boolean;
  showAllowanceOverlay: boolean;
  lengthToleranceMm: number;
}

export interface SimulationSettings {
  fabricPreset: 'cotton-twill' | 'heavy-denim' | 'silk-charmeuse' | 'technical-nylon';
  massGsm: number;
  tensionStiffness: number;
  compressionStiffness: number;
  shearStiffness: number;
  bendingStiffness: number;
  damping: number;
  friction: number;
  gravity: number;
  collisionDistanceMm: number;
  selfCollision: boolean;
  solverQuality: 'draft' | 'standard' | 'production';
  currentFrame: number;
  totalFrames: number;
  isPlaying: boolean;
}

export interface ProductionSettings {
  outputWidthMm: number;
  outputHeightMm: number;
  targetDpi: number;
  bleedMm: number;
  safeAreaMm: number;
  colorProfile: 'sRGB' | 'AdobeRGB' | 'CMYK-ISO';
  exportFormat: 'SVG' | 'PNG' | 'JSON' | 'SLATEGARMENT';
  showPrintGuides: boolean;
  transferMode: 'artwork' | 'construction';
}

export type EngineStatus =
  | 'Native'
  | 'Not installed'
  | 'Not configured'
  | 'Initializing'
  | 'Ready'
  | 'Running'
  | 'Offline'
  | 'Error';

export interface EngineInfo {
  id: string;
  name: string;
  category: string;
  version: string;
  connectionType: 'Native' | 'WASM' | 'Worker' | 'Remote Bridge' | 'Client Plugin';
  supportedOperations: string[];
  dependencies: string[];
  status: EngineStatus;
  endpointUrl?: string;
  error?: string;
}

export type WorkspaceId =
  | 'import'
  | 'geometry'
  | 'vector'
  | 'pattern'
  | 'artwork'
  | 'ai-design'
  | 'studio-3d'
  | 'sewing'
  | 'simulation'
  | 'blender'
  | 'production';

export type ViewportMode =
  | 'template'
  | 'geometry'
  | 'vector'
  | 'artwork'
  | 'pattern'
  | 'uv'
  | 'spatial-3d'
  | 'mask'
  | 'controlnet';

export type ViewportLayoutMode = 'single' | 'dual' | 'quad';

export interface HistoryEntry {
  label: string;
  timestamp: string;
  snapshot: string;
}
