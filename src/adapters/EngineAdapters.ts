import {
  Region,
  SeamPair,
  TemplateProcessingSettings,
  VectorTraceSettings,
  SimulationSettings,
  AiDesignSettings
} from '../types/dgs';

export interface ImageAnalysisAdapter {
  engineId: string;
  processTemplate(imageUrl: string, width: number, height: number, settings: TemplateProcessingSettings): Promise<{
    processedDataUrl: string;
    detectedRegions: Region[];
  }>;
}

export interface VectorReconstructionAdapter {
  engineId: string;
  traceVectorPaths(imageUrl: string, width: number, height: number, settings: VectorTraceSettings): Promise<{
    svgPaths: string[];
    regions: Region[];
  }>;
}

export interface GeometryAdapter {
  engineId: string;
  simplifyPolygon(points: [number, number][], tolerance: number): [number, number][];
  offsetPolygon(points: [number, number][], distanceNormX: number, distanceNormY: number): [number, number][];
  validateRegion(region: Region): { valid: boolean; issues: string[] };
}

export interface SewingAdapter {
  engineId: string;
  compareSeamLengths(seams: SeamPair[], regions: Region[], width: number, height: number, physicalW: number, physicalH: number): {
    seamId: string;
    lengthA: number;
    lengthB: number;
    delta: number;
    unit: 'mm' | 'px';
  }[];
}

export interface AiGenerationAdapter {
  engineId: string;
  buildWorkflowManifest(settings: AiDesignSettings, regions: Region[]): Record<string, unknown>;
}

export interface ClothSimulationAdapter {
  engineId: string;
  isLiveSolverConnected(): boolean;
  serializePhysicsConfig(settings: SimulationSettings): Record<string, unknown>;
}

export interface BlenderInterchangeAdapter {
  engineId: string;
  packageExtension: '.slategarment';
  buildManifest(payload: Record<string, unknown>): Record<string, unknown>;
}
