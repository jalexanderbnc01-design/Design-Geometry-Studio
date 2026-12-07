import {
  AiDesignSettings,
  ArtworkLayerItem,
  PatternSettings,
  ProductionSettings,
  Region,
  SeamPair,
  SimulationSettings,
  SurfaceId
} from '../types/dgs';
import { pointsToSmoothSvgPath, validateRegionGeometry } from '../utilities/geometryMath';

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadText(content: string, filename: string, mime = 'text/plain;charset=utf-8') {
  downloadBlob(new Blob([content], { type: mime }), filename);
}

export function createProceduralSampleArtworkDataUrl(): string {
  const size = 900;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  // Dark slate base
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#12151a');
  grad.addColorStop(0.5, '#1d2529');
  grad.addColorStop(1, '#0f1215');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Architectural diagonal grid
  ctx.strokeStyle = 'rgba(131, 222, 208, 0.22)';
  ctx.lineWidth = 2;
  for (let i = -size; i < size * 2; i += 48) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size * 0.65, size);
    ctx.stroke();
  }

  // Crisp vector-style concentric arcs & CAD stripes
  ctx.strokeStyle = 'rgba(231, 233, 237, 0.42)';
  ctx.lineWidth = 3;
  [180, 260, 340, 410].forEach(rad => {
    ctx.beginPath();
    ctx.arc(size * 0.5, size * 0.45, rad, 0.2, Math.PI * 1.45);
    ctx.stroke();
  });

  // Accent accent bars
  ctx.fillStyle = 'rgba(131, 222, 208, 0.78)';
  ctx.fillRect(90, 140, 220, 8);
  ctx.fillRect(580, 690, 210, 6);

  ctx.fillStyle = 'rgba(179, 219, 131, 0.65)';
  ctx.fillRect(90, 160, 120, 4);

  ctx.fillStyle = 'rgba(231, 233, 237, 0.85)';
  ctx.font = 'bold 28px monospace';
  ctx.fillText('XELIME // ARCHITECTURAL SERIES 04', 90, 118);

  return c.toDataURL('image/png');
}

export function buildBoundarySvgString(regions: Region[], width: number, height: number, curveSmoothing = 0): string {
  const paths = regions
    .filter(r => r.outer.length >= 3)
    .map(r => {
      const outerD = pointsToSmoothSvgPath(r.outer, width, height, curveSmoothing, true);
      const innerD = r.inner.length >= 3 ? pointsToSmoothSvgPath(r.inner, width, height, curveSmoothing, true) : '';
      return `  <g id="${r.id}" data-name="${r.name.replace(/"/g, '&quot;')}">
    <path d="${outerD}" fill="none" stroke="#83ded0" stroke-width="2" />${
      innerD ? `\n    <path d="${innerD}" fill="none" stroke="#b3db83" stroke-width="1.5" stroke-dasharray="6 4" />` : ''
    }
  </g>`;
    })
    .join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">\n${paths}\n</svg>`;
}

export async function renderMaskCanvas(
  regions: Region[],
  width: number,
  height: number,
  selectedOnlyId?: string | null
): Promise<HTMLCanvasElement> {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#ffffff';

  const targets = selectedOnlyId ? regions.filter(r => r.id === selectedOnlyId) : regions;
  targets.forEach(r => {
    if (r.outer.length < 3) return;
    ctx.beginPath();
    r.outer.forEach(([x, y], i) => {
      if (i === 0) ctx.moveTo(x * width, y * height);
      else ctx.lineTo(x * width, y * height);
    });
    ctx.closePath();
    ctx.fill();
  });
  return c;
}

function loadImg(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

export async function renderMaskedArtworkCanvas(
  regions: Region[],
  artworkLayers: ArtworkLayerItem[],
  width: number,
  height: number
): Promise<HTMLCanvasElement> {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, width, height);

  const validRegions = regions.filter(r => r.outer.length >= 3);
  if (validRegions.length > 0) {
    ctx.save();
    ctx.beginPath();
    validRegions.forEach(r => {
      r.outer.forEach(([x, y], i) => {
        if (i === 0) ctx.moveTo(x * width, y * height);
        else ctx.lineTo(x * width, y * height);
      });
      ctx.closePath();
    });
    ctx.clip();
  }

  for (const layer of artworkLayers) {
    if (!layer.visible) continue;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, layer.opacity / 100));
    ctx.globalCompositeOperation = layer.blendMode;
    ctx.filter = `brightness(${layer.brightness}%) contrast(${layer.contrast}%) saturate(${layer.saturation}%) hue-rotate(${layer.hue}deg)`;

    const cx = width / 2 + (layer.x / 100) * width;
    const cy = height / 2 + (layer.y / 100) * height;
    ctx.translate(cx, cy);
    ctx.rotate((layer.rotation * Math.PI) / 180);
    const s = layer.scale / 100;
    ctx.scale(s, s);

    if (layer.type === 'image' && layer.url) {
      try {
        const img = await loadImg(layer.url);
        let drawW = width;
        let drawH = height;
        if (layer.fit === 'contain') {
          const ratio = Math.min(width / img.naturalWidth, height / img.naturalHeight);
          drawW = img.naturalWidth * ratio;
          drawH = img.naturalHeight * ratio;
        } else if (layer.fit === 'cover') {
          const ratio = Math.max(width / img.naturalWidth, height / img.naturalHeight);
          drawW = img.naturalWidth * ratio;
          drawH = img.naturalHeight * ratio;
        }
        if (layer.patternRepeat === 'tile') {
          const pat = ctx.createPattern(img, 'repeat');
          if (pat) {
            ctx.fillStyle = pat;
            ctx.fillRect(-width / 2, -height / 2, width, height);
          }
        } else {
          ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
        }
      } catch {
        // Ignore broken layer image cleanly
      }
    } else if (layer.type === 'text' && layer.textContent) {
      ctx.fillStyle = layer.textColor || '#83ded0';
      ctx.font = `bold ${layer.fontSize || 72}px Inter, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(layer.textContent, 0, 0);
    } else if (layer.type === 'vector') {
      ctx.strokeStyle = layer.textColor || '#83ded0';
      ctx.fillStyle = 'rgba(131,222,208,0.18)';
      ctx.lineWidth = 6;
      const box = Math.min(width, height) * 0.25;
      if (layer.shapeKind === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, box, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (layer.shapeKind === 'diamond') {
        ctx.beginPath();
        ctx.moveTo(0, -box);
        ctx.lineTo(box, 0);
        ctx.lineTo(0, box);
        ctx.lineTo(-box, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillRect(-box, -box * 0.65, box * 2, box * 1.3);
        ctx.strokeRect(-box, -box * 0.65, box * 2, box * 1.3);
      }
    }

    ctx.restore();
  }

  if (validRegions.length > 0) ctx.restore();
  return c;
}

export async function exportCanvasAsPng(canvas: HTMLCanvasElement, filename: string) {
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
  if (blob) downloadBlob(blob, filename);
}

// CRC32 + Uncompressed ZIP store writer for .slategarment
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

export function buildZipBlob(files: { path: string; data: Uint8Array }[]): Blob {
  const enc = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = enc.encode(file.path);
    const crc = crc32(file.data);
    const size = file.data.length;

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0x5421, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, file.data);

    const central = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5421, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    central.set(nameBytes, 46);

    centralParts.push(central);
    offset += localHeader.length + size;
  }

  let centralSize = 0;
  centralParts.forEach(p => (centralSize += p.length));

  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  return new Blob([...localParts, ...centralParts, end] as BlobPart[], { type: 'application/zip' });
}

export async function exportSlateGarmentPackage(params: {
  projectName: string;
  surface: SurfaceId;
  width: number;
  height: number;
  source: string;
  regions: Region[];
  seams: SeamPair[];
  artworkLayers: ArtworkLayerItem[];
  patternSettings: PatternSettings;
  simulationSettings: SimulationSettings;
  productionSettings: ProductionSettings;
  aiSettings: AiDesignSettings;
}) {
  const enc = new TextEncoder();
  const safeName = params.projectName.replace(/[^a-z0-9_-]+/gi, '_');

  const manifest = {
    format: 'slategarment',
    specVersion: '1.0.0',
    generator: 'XELIME Design Geometry Studio V4',
    exportedAt: new Date().toISOString(),
    projectName: params.projectName,
    surface: params.surface,
    transferMode: params.productionSettings.transferMode,
    canvasPx: { width: params.width, height: params.height },
    physicalMm: {
      width: params.productionSettings.outputWidthMm,
      height: params.productionSettings.outputHeightMm
    },
    validation: params.regions.map(r => ({
      id: r.id,
      name: r.name,
      verified: r.verified,
      ...validateRegionGeometry(r)
    })),
    panels: params.regions,
    seams: params.seams,
    patternSettings: params.patternSettings,
    simulationConfig: params.simulationSettings,
    aiPrompt: params.aiSettings.positivePrompt
  };

  const svgStr = buildBoundarySvgString(params.regions, params.width, params.height);
  const maskCanvas = await renderMaskCanvas(params.regions, Math.min(2048, params.width), Math.min(2048, params.height));
  const maskBytes = new Uint8Array(
    await (await new Promise<Blob>(res => maskCanvas.toBlob(b => res(b!), 'image/png'))).arrayBuffer()
  );

  const files: { path: string; data: Uint8Array }[] = [
    { path: 'manifest.json', data: enc.encode(JSON.stringify(manifest, null, 2)) },
    { path: 'Patterns/boundaries.svg', data: enc.encode(svgStr) },
    { path: 'Geometry/seams.json', data: enc.encode(JSON.stringify(params.seams, null, 2)) },
    { path: 'Masks/all_regions.png', data: maskBytes }
  ];

  if (params.artworkLayers.some(l => l.visible)) {
    const artCanvas = await renderMaskedArtworkCanvas(
      params.regions,
      params.artworkLayers,
      Math.min(2048, params.width),
      Math.min(2048, params.height)
    );
    const artBytes = new Uint8Array(
      await (await new Promise<Blob>(res => artCanvas.toBlob(b => res(b!), 'image/png'))).arrayBuffer()
    );
    files.push({ path: 'Textures/artwork_clipped.png', data: artBytes });
  }

  const blob = buildZipBlob(files);
  downloadBlob(blob, `${safeName}.slategarment`);
}
