import { Region, RegionPoint, TemplateProcessingSettings } from '../types/dgs';
import { douglasPeucker, polygonAreaNormalized } from './geometryMath';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = err => reject(err);
    img.src = src;
  });
}

function boxBlurGray(gray: Float32Array, w: number, h: number, radius: number): Float32Array {
  if (radius <= 0) return gray;
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let sum = 0;
      let count = 0;
      for (let dy = -radius; dy <= radius; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) continue;
        for (let dx = -radius; dx <= radius; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= w) continue;
          sum += gray[ny * w + nx];
          count++;
        }
      }
      out[y * w + x] = sum / (count || 1);
    }
  }
  return out;
}

function morphBinary(mask: Uint8Array, w: number, h: number, mode: 'erode' | 'dilate'): Uint8Array {
  const out = new Uint8Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      let val = mode === 'erode' ? 1 : 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const v = mask[(y + dy) * w + (x + dx)];
          if (mode === 'erode' && v === 0) val = 0;
          if (mode === 'dilate' && v === 1) val = 1;
        }
      }
      out[y * w + x] = val;
    }
  }
  return out;
}

export async function processTemplateImage(
  imageUrl: string,
  settings: TemplateProcessingSettings
): Promise<{ processedDataUrl: string; edgeDataUrl: string; detectedRegions: Region[] }> {
  const img = await loadImage(imageUrl);
  const maxW = 340;
  const scale = Math.min(1, maxW / Math.max(1, img.naturalWidth || 800));
  const w = Math.max(64, Math.round((img.naturalWidth || 800) * scale));
  const h = Math.max(64, Math.round((img.naturalHeight || 600) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  const srcData = ctx.getImageData(0, 0, w, h);
  const px = srcData.data;

  // Step 1: Brightness + Contrast + Luma
  const contrastFactor = (259 * (settings.contrast + 255)) / (255 * (259 - settings.contrast));
  const gray = new Float32Array(w * h);
  const processedPx = new Uint8ClampedArray(px.length);

  for (let i = 0; i < w * h; i++) {
    const idx = i * 4;
    let r = contrastFactor * (px[idx] - 128) + 128 + settings.brightness * 1.4;
    let g = contrastFactor * (px[idx + 1] - 128) + 128 + settings.brightness * 1.4;
    let b = contrastFactor * (px[idx + 2] - 128) + 128 + settings.brightness * 1.4;
    r = Math.max(0, Math.min(255, r));
    g = Math.max(0, Math.min(255, g));
    b = Math.max(0, Math.min(255, b));
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    gray[i] = luma;

    if (settings.grayscale) {
      processedPx[idx] = luma;
      processedPx[idx + 1] = luma;
      processedPx[idx + 2] = luma;
      processedPx[idx + 3] = 255;
    } else {
      processedPx[idx] = r;
      processedPx[idx + 1] = g;
      processedPx[idx + 2] = b;
      processedPx[idx + 3] = 255;
    }
  }

  // Step 2: Blur + Noise Reduction
  let smoothed = boxBlurGray(gray, w, h, Math.min(4, settings.blurRadius + Math.floor(settings.noiseReduction / 2)));

  // Step 3: Binary / Adaptive Threshold to find dark foreground mask
  let fgMask: Uint8Array = new Uint8Array(w * h);
  if (settings.adaptiveThreshold) {
    const localMean = boxBlurGray(smoothed, w, h, Math.max(3, Math.floor(settings.adaptiveBlockSize / 2)));
    for (let i = 0; i < w * h; i++) {
      fgMask[i] = smoothed[i] < localMean[i] - 10 ? 1 : 0;
    }
  } else {
    for (let i = 0; i < w * h; i++) {
      fgMask[i] = smoothed[i] < settings.binaryThreshold ? 1 : 0;
    }
  }

  // Step 4: Erosion & Dilation
  for (let e = 0; e < settings.erodeIterations; e++) fgMask = morphBinary(fgMask, w, h, 'erode');
  for (let d = 0; d < settings.dilateIterations; d++) fgMask = morphBinary(fgMask, w, h, 'dilate');

  // Step 5: Sobel / Canny-style Edge Map
  const edgeData = new Uint8ClampedArray(px.length);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const gx =
        -smoothed[(y - 1) * w + (x - 1)] +
        smoothed[(y - 1) * w + (x + 1)] -
        2 * smoothed[y * w + (x - 1)] +
        2 * smoothed[y * w + (x + 1)] -
        smoothed[(y + 1) * w + (x - 1)] +
        smoothed[(y + 1) * w + (x + 1)];
      const gy =
        -smoothed[(y - 1) * w + (x - 1)] -
        2 * smoothed[(y - 1) * w + x] -
        smoothed[(y - 1) * w + (x + 1)] +
        smoothed[(y + 1) * w + (x - 1)] +
        2 * smoothed[(y + 1) * w + x] +
        smoothed[(y + 1) * w + (x + 1)];
      const mag = Math.hypot(gx, gy);
      const isStrong = mag >= settings.cannyHigh;
      const isWeak = mag >= settings.cannyLow && mag < settings.cannyHigh;
      const v = isStrong ? 255 : isWeak ? 140 : 0;
      const idx = (y * w + x) * 4;
      edgeData[idx] = v;
      edgeData[idx + 1] = v === 255 ? 255 : v;
      edgeData[idx + 2] = v;
      edgeData[idx + 3] = 255;
    }
  }

  // Create processed preview (shows thresholded or adjusted grayscale/color)
  if (settings.grayscale && settings.adaptiveThreshold) {
    for (let i = 0; i < w * h; i++) {
      const v = fgMask[i] ? 24 : 238;
      processedPx[i * 4] = v;
      processedPx[i * 4 + 1] = v;
      processedPx[i * 4 + 2] = v;
    }
  }

  const procCanvas = document.createElement('canvas');
  procCanvas.width = w;
  procCanvas.height = h;
  const procCtx = procCanvas.getContext('2d')!;
  const procImgData = procCtx.createImageData(w, h);
  procImgData.data.set(processedPx);
  procCtx.putImageData(procImgData, 0, 0);

  const edgeCanvas = document.createElement('canvas');
  edgeCanvas.width = w;
  edgeCanvas.height = h;
  const edgeCtx = edgeCanvas.getContext('2d')!;
  const edgeImgData = edgeCtx.createImageData(w, h);
  edgeImgData.data.set(edgeData);
  edgeCtx.putImageData(edgeImgData, 0, 0);

  // Step 6: Connected Components Contour Scan
  const visited = new Uint8Array(w * h);
  const components: Region[] = [];
  const minPixels = Math.max(25, w * h * settings.minContourArea);

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      if (fgMask[idx] === 1 && !visited[idx]) {
        const queue: number[] = [idx];
        const compMask = new Uint8Array(w * h);
        visited[idx] = 1;
        compMask[idx] = 1;
        let head = 0;
        let minX = x,
          maxX = x,
          minY = y,
          maxY = y;

        while (head < queue.length) {
          const cur = queue[head++];
          const cx = cur % w;
          const cy = Math.floor(cur / w);
          if (cx < minX) minX = cx;
          if (cx > maxX) maxX = cx;
          if (cy < minY) minY = cy;
          if (cy > maxY) maxY = cy;

          const neighbors = [cur - 1, cur + 1, cur - w, cur + w];
          for (const nIdx of neighbors) {
            if (nIdx >= 0 && nIdx < w * h && fgMask[nIdx] === 1 && !visited[nIdx]) {
              visited[nIdx] = 1;
              compMask[nIdx] = 1;
              queue.push(nIdx);
            }
          }
        }

        if (queue.length >= minPixels) {
          // Trace outer boundary of this component via radial / perimeter sweep + Moore tracing
          const boundaryPts = traceComponentBoundary(compMask, w, h, x, y);
          const simplified = douglasPeucker(boundaryPts, settings.approxEpsilon);
          if (simplified.length >= 3 && polygonAreaNormalized(simplified) >= settings.minContourArea * 0.4) {
            const rNum = components.length + 1;
            components.push({
              id: 'R' + String(rNum).padStart(2, '0'),
              name: `Detected Panel ${rNum}`,
              outer: simplified.map(([pxNorm, pyNorm]) => [+pxNorm.toFixed(4), +pyNorm.toFixed(4)]),
              inner: [],
              verified: false,
              source: 'Canvas 2D raster scan',
              instruction: '',
              pattern: { bodyRegion: '', grain: 90, allowance: null }
            });
          }
        }
      }
    }
  }

  return {
    processedDataUrl: procCanvas.toDataURL('image/png'),
    edgeDataUrl: edgeCanvas.toDataURL('image/png'),
    detectedRegions: components.slice(0, 16)
  };
}

function traceComponentBoundary(mask: Uint8Array, w: number, h: number, startX: number, startY: number): RegionPoint[] {
  const dirs = [
    [1, 0],
    [1, 1],
    [0, 1],
    [-1, 1],
    [-1, 0],
    [-1, -1],
    [0, -1],
    [1, -1]
  ];
  const pts: RegionPoint[] = [];
  let cx = startX;
  let cy = startY;
  let prevDir = 7;
  let guard = 0;
  const maxSteps = w * h;

  do {
    pts.push([cx / w, cy / h]);
    let found = false;
    const s = (prevDir + 5) % 8;
    for (let k = 0; k < 8; k++) {
      const dir = (s + k) % 8;
      const nx = cx + dirs[dir][0];
      const ny = cy + dirs[dir][1];
      if (nx >= 0 && nx < w && ny >= 0 && ny < h && mask[ny * w + nx] === 1) {
        cx = nx;
        cy = ny;
        prevDir = dir;
        found = true;
        break;
      }
    }
    if (!found) break;
    guard++;
  } while ((cx !== startX || cy !== startY) && guard < maxSteps);

  return pts;
}
