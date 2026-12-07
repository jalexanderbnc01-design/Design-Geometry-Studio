import { Region, VectorTraceSettings } from '../types/dgs';
import { douglasPeucker, pointsToSmoothSvgPath, polygonAreaNormalized } from './geometryMath';
import { processTemplateImage } from './imageProcessing';

export async function runNativeVectorTrace(
  imageUrl: string,
  width: number,
  height: number,
  settings: VectorTraceSettings
): Promise<{ svgText: string; regions: Region[]; nodeCount: number }> {
  const epsilon = Math.max(0.002, 0.002 + (settings.nodeReduction / 100) * 0.018);
  const { detectedRegions } = await processTemplateImage(imageUrl, {
    brightness: 0,
    contrast: settings.mode === 'color' ? settings.colorPrecision * 6 : 15,
    grayscale: settings.mode === 'monochrome',
    binaryThreshold: 190 - Math.round(settings.gradientStep * 0.25),
    adaptiveThreshold: false,
    adaptiveBlockSize: 9,
    cannyLow: 50,
    cannyHigh: 150,
    blurRadius: settings.filterSpeckle > 16 ? 2 : 1,
    noiseReduction: Math.min(3, Math.floor(settings.filterSpeckle / 16)),
    erodeIterations: 0,
    dilateIterations: 0,
    minContourArea: Math.max(0.003, settings.minRegionSize / 100),
    approxEpsilon: epsilon,
    previewProcessed: false,
    showDetectionPreview: false,
    compareSplit: 50
  });

  const tracedRegions: Region[] = detectedRegions.map((r, i) => ({
    ...r,
    outer: douglasPeucker(r.outer, epsilon).map(([x, y]) => [
      +x.toFixed(settings.pathPrecision),
      +y.toFixed(settings.pathPrecision)
    ]),
    source: `Native SVG Trace (${settings.curveFitting}) #${i + 1}`
  }));

  const pathsMarkup = tracedRegions
    .filter(r => r.outer.length >= 3 && polygonAreaNormalized(r.outer) >= settings.minRegionSize / 1000)
    .map(r => {
      const smoothing = settings.curveFitting === 'spline' ? settings.splineSmoothing : 0;
      const d = pointsToSmoothSvgPath(r.outer, width, height, smoothing, true);
      return `  <path id="${r.id}" d="${d}" fill="rgba(131,222,208,0.14)" stroke="#83ded0" stroke-width="2" />`;
    })
    .join('\n');

  const nodeCount = tracedRegions.reduce((acc, r) => acc + r.outer.length, 0);
  const svgText = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">\n${pathsMarkup}\n</svg>`;

  return {
    svgText,
    regions: tracedRegions,
    nodeCount
  };
}
