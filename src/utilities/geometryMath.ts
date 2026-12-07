import { Region, RegionPoint } from '../types/dgs';

export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function polygonSignedArea(pts: RegionPoint[]): number {
  if (pts.length < 3) return 0;
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length;
    area += pts[i][0] * pts[j][1] - pts[j][0] * pts[i][1];
  }
  return area / 2;
}

export function polygonAreaNormalized(pts: RegionPoint[]): number {
  return Math.abs(polygonSignedArea(pts));
}

export function polygonWinding(pts: RegionPoint[]): 'CW' | 'CCW' {
  // In screen space (Y down), positive signed area corresponds to clockwise order
  return polygonSignedArea(pts) >= 0 ? 'CW' : 'CCW';
}

export function reversePolygon(pts: RegionPoint[]): RegionPoint[] {
  return [...pts].reverse();
}

export function edgeLengthPx(a: RegionPoint, b: RegionPoint, width: number, height: number): number {
  const dx = (b[0] - a[0]) * width;
  const dy = (b[1] - a[1]) * height;
  return Math.hypot(dx, dy);
}

export function edgeLengthMm(
  a: RegionPoint,
  b: RegionPoint,
  physicalW: number,
  physicalH: number,
  width: number,
  height: number
): { value: number; unit: 'mm' | 'px' } {
  if (physicalW > 0 && physicalH > 0) {
    const dx = (b[0] - a[0]) * physicalW;
    const dy = (b[1] - a[1]) * physicalH;
    return { value: Math.hypot(dx, dy), unit: 'mm' };
  }
  return { value: edgeLengthPx(a, b, width, height), unit: 'px' };
}

export function polygonPerimeterPx(pts: RegionPoint[], width: number, height: number, closed = true): number {
  if (pts.length < 2) return 0;
  let total = 0;
  const limit = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < limit; i++) {
    const next = (i + 1) % pts.length;
    total += edgeLengthPx(pts[i], pts[next], width, height);
  }
  return total;
}

export function polygonBounds(pts: RegionPoint[]): { minX: number; minY: number; maxX: number; maxY: number } {
  if (!pts.length) return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
  let minX = 1,
    minY = 1,
    maxX = 0,
    maxY = 0;
  for (const [x, y] of pts) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  return { minX, minY, maxX, maxY };
}

export function polygonCentroid(pts: RegionPoint[]): RegionPoint {
  if (!pts.length) return [0.5, 0.5];
  let sx = 0,
    sy = 0;
  for (const [x, y] of pts) {
    sx += x;
    sy += y;
  }
  return [sx / pts.length, sy / pts.length];
}

function pointToSegmentDist(p: RegionPoint, a: RegionPoint, b: RegionPoint): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(p[0] - a[0], p[1] - a[1]);
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / lenSq));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

export function douglasPeucker(pts: RegionPoint[], epsilon: number): RegionPoint[] {
  if (pts.length <= 3) return pts;
  let maxDist = 0;
  let index = 0;
  const end = pts.length - 1;
  for (let i = 1; i < end; i++) {
    const d = pointToSegmentDist(pts[i], pts[0], pts[end]);
    if (d > maxDist) {
      maxDist = d;
      index = i;
    }
  }
  if (maxDist > epsilon) {
    const left = douglasPeucker(pts.slice(0, index + 1), epsilon);
    const right = douglasPeucker(pts.slice(index), epsilon);
    return [...left.slice(0, -1), ...right];
  }
  return [pts[0], pts[end]];
}

function ccw(A: RegionPoint, B: RegionPoint, C: RegionPoint): boolean {
  return (C[1] - A[1]) * (B[0] - A[0]) > (B[1] - A[1]) * (C[0] - A[0]);
}

export function segmentsIntersect(a1: RegionPoint, a2: RegionPoint, b1: RegionPoint, b2: RegionPoint): boolean {
  return ccw(a1, b1, b2) !== ccw(a2, b1, b2) && ccw(a1, a2, b1) !== ccw(a1, a2, b2);
}

export function hasSelfIntersection(pts: RegionPoint[]): boolean {
  const n = pts.length;
  if (n < 4) return false;
  for (let i = 0; i < n; i++) {
    const a1 = pts[i];
    const a2 = pts[(i + 1) % n];
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const b1 = pts[j];
      const b2 = pts[(j + 1) % n];
      if (segmentsIntersect(a1, a2, b1, b2)) return true;
    }
  }
  return false;
}

export function pointInPolygon(pt: RegionPoint, poly: RegionPoint[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0],
      yi = poly[i][1];
    const xj = poly[j][0],
      yj = poly[j][1];
    const intersect = yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function validateRegionGeometry(region: Region): { valid: boolean; issues: string[] } {
  const issues: string[] = [];
  if (region.outer.length < 3) {
    issues.push('Outer contour requires at least 3 vertices.');
  } else {
    if (polygonAreaNormalized(region.outer) < 0.0001) {
      issues.push('Outer contour has near-zero area.');
    }
    if (hasSelfIntersection(region.outer)) {
      issues.push('Outer contour has self-intersecting edges.');
    }
  }
  if (region.inner.length > 0 && region.inner.length < 3) {
    issues.push('Inner guide has fewer than 3 vertices.');
  } else if (region.inner.length >= 3 && hasSelfIntersection(region.inner)) {
    issues.push('Inner guide has self-intersecting edges.');
  }
  return { valid: issues.length === 0, issues };
}

export function offsetPolygon(pts: RegionPoint[], distNormX: number, distNormY: number): RegionPoint[] {
  if (pts.length < 3) return pts;
  const windingSign = polygonSignedArea(pts) >= 0 ? 1 : -1;
  const n = pts.length;
  const result: RegionPoint[] = [];

  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const curr = pts[i];
    const next = pts[(i + 1) % n];

    const e1x = curr[0] - prev[0];
    const e1y = curr[1] - prev[1];
    const l1 = Math.hypot(e1x, e1y) || 1;
    const n1x = (e1y / l1) * windingSign;
    const n1y = (-e1x / l1) * windingSign;

    const e2x = next[0] - curr[0];
    const e2y = next[1] - curr[1];
    const l2 = Math.hypot(e2x, e2y) || 1;
    const n2x = (e2y / l2) * windingSign;
    const n2y = (-e2x / l2) * windingSign;

    let bx = n1x + n2x;
    let by = n1y + n2y;
    const bl = Math.hypot(bx, by);
    if (bl < 1e-4) {
      bx = n1x;
      by = n1y;
    } else {
      bx /= bl;
      by /= bl;
    }
    const dot = Math.max(0.35, n1x * bx + n1y * by);
    const miterScale = Math.min(2.2, 1 / dot);
    result.push([
      clamp01(+(curr[0] + bx * distNormX * miterScale).toFixed(4)),
      clamp01(+(curr[1] + by * distNormY * miterScale).toFixed(4))
    ]);
  }
  return result;
}

export function mirrorPolygon(pts: RegionPoint[], axis: 'vertical' | 'horizontal'): RegionPoint[] {
  if (axis === 'vertical') {
    return pts.map(([x, y]) => [clamp01(+(1 - x).toFixed(4)), y]);
  }
  return pts.map(([x, y]) => [x, clamp01(+(1 - y).toFixed(4))]);
}

export function polygonBooleanRaster(
  polyA: RegionPoint[],
  polyB: RegionPoint[],
  op: 'union' | 'subtract' | 'intersect'
): RegionPoint[] {
  const S = 220;
  const drawMask = (poly: RegionPoint[]) => {
    const c = document.createElement('canvas');
    c.width = S;
    c.height = S;
    const ctx = c.getContext('2d');
    if (!ctx) return new Uint8ClampedArray(S * S);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, S, S);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    poly.forEach(([x, y], i) => {
      if (i === 0) ctx.moveTo(x * S, y * S);
      else ctx.lineTo(x * S, y * S);
    });
    ctx.closePath();
    ctx.fill();
    const data = ctx.getImageData(0, 0, S, S).data;
    const mask = new Uint8ClampedArray(S * S);
    for (let i = 0; i < S * S; i++) mask[i] = data[i * 4] > 127 ? 1 : 0;
    return mask;
  };

  const mA = drawMask(polyA);
  const mB = drawMask(polyB);
  const out = new Uint8ClampedArray(S * S);
  for (let i = 0; i < S * S; i++) {
    if (op === 'union') out[i] = mA[i] || mB[i] ? 1 : 0;
    else if (op === 'subtract') out[i] = mA[i] && !mB[i] ? 1 : 0;
    else out[i] = mA[i] && mB[i] ? 1 : 0;
  }

  const contour = traceLargestMaskContour(out, S, S);
  return contour.length >= 3 ? douglasPeucker(contour, 0.006) : [];
}

export function traceLargestMaskContour(mask: Uint8ClampedArray, w: number, h: number): RegionPoint[] {
  let startX = -1;
  let startY = -1;
  for (let y = 1; y < h - 1 && startX < 0; y++) {
    for (let x = 1; x < w - 1; x++) {
      if (mask[y * w + x] === 1) {
        startX = x;
        startY = y;
        break;
      }
    }
  }
  if (startX < 0) return [];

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
  const maxSteps = w * h * 2;

  do {
    pts.push([+(cx / w).toFixed(4), +(cy / h).toFixed(4)]);
    let found = false;
    const searchStart = (prevDir + 5) % 8;
    for (let k = 0; k < 8; k++) {
      const dir = (searchStart + k) % 8;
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

export function snapPointToGrid(
  pt: RegionPoint,
  width: number,
  height: number,
  gridPx: number
): RegionPoint {
  const gx = gridPx / width;
  const gy = gridPx / height;
  return [
    clamp01(+(Math.round(pt[0] / gx) * gx).toFixed(4)),
    clamp01(+(Math.round(pt[1] / gy) * gy).toFixed(4))
  ];
}

export function snapPointToVertices(
  pt: RegionPoint,
  regions: Region[],
  excludeRegionId: string | null,
  excludeVertexIdx: number | null,
  thresholdNorm = 0.015
): RegionPoint {
  let best = pt;
  let bestDist = thresholdNorm;
  for (const r of regions) {
    for (let i = 0; i < r.outer.length; i++) {
      if (r.id === excludeRegionId && i === excludeVertexIdx) continue;
      const d = Math.hypot(r.outer[i][0] - pt[0], r.outer[i][1] - pt[1]);
      if (d < bestDist) {
        bestDist = d;
        best = r.outer[i];
      }
    }
  }
  return best;
}

export function pointsToSmoothSvgPath(
  pts: RegionPoint[],
  width: number,
  height: number,
  smoothingPercent: number,
  closed = true
): string {
  if (!pts.length) return '';
  if (pts.length < 3 || smoothingPercent <= 0) {
    const coords = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${(x * width).toFixed(2)} ${(y * height).toFixed(2)}`);
    return closed ? `${coords.join(' ')} Z` : coords.join(' ');
  }

  const tension = (smoothingPercent / 100) * 0.35;
  const n = pts.length;
  const start = `M ${(pts[0][0] * width).toFixed(2)} ${(pts[0][1] * height).toFixed(2)}`;
  const segments: string[] = [start];

  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];

    const cp1x = (p1[0] + (p2[0] - p0[0]) * tension) * width;
    const cp1y = (p1[1] + (p2[1] - p0[1]) * tension) * height;
    const cp2x = (p2[0] - (p3[0] - p1[0]) * tension) * width;
    const cp2y = (p2[1] - (p3[1] - p1[1]) * tension) * height;
    segments.push(
      `C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${(p2[0] * width).toFixed(2)} ${(p2[1] * height).toFixed(2)}`
    );
  }
  if (closed) segments.push('Z');
  return segments.join(' ');
}

export function sampleSvgTextToRegions(svgText: string, fallbackW: number, fallbackH: number): Region[] {
  if (!svgText.trim()) return [];
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgText, 'image/svg+xml');
  const svgEl = doc.querySelector('svg');
  if (!svgEl) return [];

  const hiddenHost = document.createElement('div');
  hiddenHost.style.position = 'fixed';
  hiddenHost.style.left = '-99999px';
  hiddenHost.style.top = '-99999px';
  hiddenHost.style.visibility = 'hidden';
  document.body.appendChild(hiddenHost);

  try {
    const cloned = document.importNode(svgEl, true) as SVGSVGElement;
    const vb = cloned.viewBox?.baseVal;
    const w = vb && vb.width > 0 ? vb.width : parseFloat(cloned.getAttribute('width') || '') || fallbackW || 1000;
    const h = vb && vb.height > 0 ? vb.height : parseFloat(cloned.getAttribute('height') || '') || fallbackH || 1000;
    cloned.setAttribute('width', String(w));
    cloned.setAttribute('height', String(h));
    hiddenHost.appendChild(cloned);

    const shapes = Array.from(cloned.querySelectorAll('path, polygon, rect, circle, ellipse')) as SVGGeometryElement[];
    const extracted: Region[] = [];

    shapes.forEach((el, idx) => {
      if (typeof el.getTotalLength !== 'function') return;
      const total = el.getTotalLength();
      if (!total || total < 12) return;
      const sampleCount = Math.min(96, Math.max(16, Math.round(total / 16)));
      const ctm = el.getCTM();
      const rawPts: RegionPoint[] = [];

      for (let i = 0; i < sampleCount; i++) {
        const pt = el.getPointAtLength((i / sampleCount) * total);
        const mapped = ctm ? pt.matrixTransform(ctm) : pt;
        rawPts.push([clamp01(mapped.x / w), clamp01(mapped.y / h)]);
      }

      const simplified = douglasPeucker(rawPts, 0.005);
      if (simplified.length >= 3 && polygonAreaNormalized(simplified) > 0.002) {
        const n = extracted.length + 1;
        extracted.push({
          id: 'R' + String(n).padStart(2, '0'),
          name: el.getAttribute('id') || `SVG Shape ${n}`,
          outer: simplified.map(([x, y]) => [+x.toFixed(4), +y.toFixed(4)]),
          inner: [],
          verified: false,
          source: `SVG path #${idx + 1}`,
          instruction: '',
          pattern: { bodyRegion: '', grain: 90, allowance: null }
        });
      }
    });

    return extracted.slice(0, 24);
  } finally {
    document.body.removeChild(hiddenHost);
  }
}
