import React, { useState } from 'react';
import { useProject } from '../store/ProjectContext';
import { GeometryToolId, RegionPoint } from '../types/dgs';
import { SliderControl, ToggleControl } from '../components/EngineeringControl';
import {
  mirrorPolygon,
  offsetPolygon,
  polygonAreaNormalized,
  polygonBooleanRaster,
  polygonBounds,
  polygonPerimeterPx,
  polygonWinding,
  reversePolygon,
  validateRegionGeometry
} from '../utilities/geometryMath';

const TOOLS: { id: GeometryToolId; label: string; short: string }[] = [
  { id: 'select', label: 'Select', short: 'Sel' },
  { id: 'direct-select', label: 'Direct Select', short: 'Dir' },
  { id: 'pen', label: 'Pen', short: 'Pen' },
  { id: 'bezier-pen', label: 'Bézier Pen', short: 'Béz' },
  { id: 'add-anchor', label: 'Add Anchor', short: '+Pt' },
  { id: 'delete-anchor', label: 'Delete Anchor', short: '-Pt' },
  { id: 'convert-anchor', label: 'Convert Anchor', short: 'Cnv' },
  { id: 'join-paths', label: 'Join Paths', short: 'Join' },
  { id: 'close-paths', label: 'Close Paths', short: 'Cls' },
  { id: 'offset-paths', label: 'Offset Paths', short: 'Off' },
  { id: 'trim', label: 'Trim', short: 'Trm' },
  { id: 'extend', label: 'Extend', short: 'Ext' },
  { id: 'union', label: 'Union', short: 'Uni' },
  { id: 'subtract', label: 'Subtract', short: 'Sub' },
  { id: 'intersect', label: 'Intersect', short: 'Int' },
  { id: 'mirror', label: 'Mirror', short: 'Mir' },
  { id: 'measure', label: 'Measure', short: 'Msr' },
  { id: 'snap', label: 'Snap', short: 'Snp' }
];

export function GeometryInspector() {
  const {
    width,
    height,
    physicalW,
    physicalH,
    regions,
    selectedRegionId,
    setSelectedRegionId,
    boundaryType,
    setBoundaryType,
    updateRegion,
    addRegion,
    deleteRegion,
    verifyRegion,
    geometrySettings,
    setGeometrySettings,
    notify
  } = useProject();

  const [coordsUnits, setCoordsUnits] = useState<'px' | 'norm'>('px');
  const [secondaryRegionId, setSecondaryRegionId] = useState<string>(regions[0]?.id || '');

  const currentRegion = regions.find(r => r.id === selectedRegionId) || null;
  const secondaryRegion = regions.find(r => r.id === secondaryRegionId && r.id !== selectedRegionId) || regions.find(r => r.id !== selectedRegionId) || null;
  const activePoints = currentRegion ? currentRegion[boundaryType] || [] : [];

  const handleToolClick = (toolId: GeometryToolId) => {
    setGeometrySettings({ activeTool: toolId });

    if (!currentRegion && ['offset-paths', 'mirror', 'close-paths', 'trim', 'extend'].includes(toolId)) {
      notify('Select a region first');
      return;
    }

    if (toolId === 'snap') {
      setGeometrySettings({ snapToGrid: !geometrySettings.snapToGrid, activeTool: 'select' });
      notify(`Grid snap ${!geometrySettings.snapToGrid ? 'enabled' : 'disabled'}`);
    } else if (toolId === 'offset-paths' && currentRegion) {
      const dx = geometrySettings.offsetDistancePx / width;
      const dy = geometrySettings.offsetDistancePx / height;
      const offsetPts = offsetPolygon(currentRegion[boundaryType], dx, dy);
      updateRegion(currentRegion.id, { [boundaryType]: offsetPts }, `Offset ${currentRegion.id} (${geometrySettings.offsetDistancePx}px)`);
      notify(`Applied ${geometrySettings.offsetDistancePx}px offset to ${currentRegion.id}`);
    } else if (toolId === 'mirror' && currentRegion) {
      const mirrored = mirrorPolygon(currentRegion.outer, geometrySettings.mirrorAxis);
      addRegion({
        name: `${currentRegion.name} (Mirror)`,
        outer: mirrored,
        inner: currentRegion.inner.length ? mirrorPolygon(currentRegion.inner, geometrySettings.mirrorAxis) : [],
        source: `Mirrored from ${currentRegion.id}`
      });
    } else if ((toolId === 'union' || toolId === 'subtract' || toolId === 'intersect') && currentRegion && secondaryRegion) {
      const resultPts = polygonBooleanRaster(currentRegion.outer, secondaryRegion.outer, toolId);
      if (resultPts.length < 3) {
        notify(`Boolean ${toolId} produced empty region`);
        return;
      }
      addRegion({
        name: `${currentRegion.id} ${toolId} ${secondaryRegion.id}`,
        outer: resultPts,
        source: `Boolean ${toolId}`
      });
    } else if (toolId === 'join-paths' && currentRegion && secondaryRegion) {
      const joined = [...currentRegion.outer, ...secondaryRegion.outer];
      updateRegion(currentRegion.id, { outer: joined }, `Join ${currentRegion.id} + ${secondaryRegion.id}`);
      notify(`Joined ${secondaryRegion.id} vertices into ${currentRegion.id}`);
    } else if (toolId === 'close-paths' && currentRegion) {
      const pts = currentRegion[boundaryType];
      if (pts.length >= 3) {
        const last = pts[pts.length - 1];
        const first = pts[0];
        if (Math.hypot(last[0] - first[0], last[1] - first[1]) < 0.004) {
          updateRegion(currentRegion.id, { [boundaryType]: pts.slice(0, -1) }, 'Close duplicate endpoint');
        }
        notify('Polygon closed & normalized');
      }
    } else if (toolId === 'trim' && currentRegion) {
      const pts = currentRegion[boundaryType];
      if (pts.length > 3) {
        updateRegion(currentRegion.id, { [boundaryType]: pts.slice(0, -1) }, 'Trim last vertex');
        notify('Trimmed trailing vertex segment');
      }
    } else if (toolId === 'extend' && currentRegion) {
      const pts = currentRegion[boundaryType];
      if (pts.length >= 2) {
        const last = pts[pts.length - 1];
        const prev = pts[pts.length - 2];
        const ext: RegionPoint = [
          Math.max(0, Math.min(1, +(last[0] + (last[0] - prev[0]) * 0.25).toFixed(4))),
          Math.max(0, Math.min(1, +(last[1] + (last[1] - prev[1]) * 0.25).toFixed(4)))
        ];
        updateRegion(currentRegion.id, { [boundaryType]: [...pts, ext] }, 'Extend terminal segment');
        notify('Extended terminal vector segment');
      }
    }
  };

  const bounds = polygonBounds(activePoints);
  const boundsLabel = activePoints.length
    ? `${Math.round((bounds.maxX - bounds.minX) * width)} × ${Math.round((bounds.maxY - bounds.minY) * height)} px`
    : '0 × 0 px';
  const perimPx = polygonPerimeterPx(activePoints, width, height);
  const perimMm = physicalW > 0 && physicalH > 0 ? polygonPerimeterPx(activePoints, physicalW, physicalH) : null;
  const winding = polygonWinding(activePoints);
  const validation = currentRegion ? validateRegionGeometry(currentRegion) : { valid: false, issues: ['No region selected'] };

  const updatePointCell = (idx: number, axis: 0 | 1, rawVal: string) => {
    if (!currentRegion) return;
    const num = parseFloat(rawVal);
    if (Number.isNaN(num)) return;
    const norm = coordsUnits === 'px' ? num / (axis === 0 ? width : height) : num;
    const clamped = Math.max(0, Math.min(1, +norm.toFixed(4)));
    const nextPts = [...activePoints];
    const pt: RegionPoint = [...nextPts[idx]] as RegionPoint;
    pt[axis] = clamped;
    nextPts[idx] = pt;
    updateRegion(currentRegion.id, { [boundaryType]: nextPts });
  };

  return (
    <div className="p-3.5 space-y-3.5">
      {/* 18-Tool Vector CAD Toolbar */}
      <div className="p-3 bg-[#15181c] border border-[#343940] rounded space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.6px] m-0">Vector CAD Toolbar</h2>
          <span className="font-mono text-[10px] text-[#83ded0]">{geometrySettings.activeTool.toUpperCase()}</span>
        </div>
        <div className="grid grid-cols-3 gap-1">
          {TOOLS.map(t => {
            const active = geometrySettings.activeTool === t.id;
            return (
              <button
                key={t.id}
                onClick={() => handleToolClick(t.id)}
                title={t.label}
                className={`px-1.5 py-1.5 rounded text-[10px] font-mono border truncate transition-colors ${
                  active
                    ? 'bg-[#28433f] border-[#83ded0] text-[#83ded0] font-semibold'
                    : 'bg-[#121518] border-[#343940] text-[#a4adb8] hover:border-[#83ded0] hover:text-[#e7e9ed]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <SliderControl
          specId="geo.offsetDistance"
          label="Offset Distance"
          value={geometrySettings.offsetDistancePx}
          min={-80}
          max={80}
          step={2}
          unit="px"
          onChange={v => setGeometrySettings({ offsetDistancePx: v })}
        />

        <div className="grid grid-cols-2 gap-2">
          <ToggleControl
            specId="geo.snapToGrid"
            label="Grid Snap"
            checked={geometrySettings.snapToGrid}
            onChange={v => setGeometrySettings({ snapToGrid: v })}
          />
          <ToggleControl
            label="Vertex Snap"
            checked={geometrySettings.snapToVertex}
            onChange={v => setGeometrySettings({ snapToVertex: v })}
          />
        </div>

        <div>
          <label className="block text-[10px] text-[#a4adb8] mb-1">Partner Region (Boolean / Join)</label>
          <select
            value={secondaryRegion?.id || ''}
            onChange={e => setSecondaryRegionId(e.target.value)}
            className="w-full bg-[#121518] border border-[#343940] rounded px-2 py-1 text-[11px] text-[#e7e9ed]"
          >
            {regions
              .filter(r => r.id !== selectedRegionId)
              .map(r => (
                <option key={r.id} value={r.id}>
                  {r.id} — {r.name}
                </option>
              ))}
          </select>
        </div>
      </div>

      {/* Region Metrics & Validation */}
      <div className="p-3 bg-[#15181c] border border-[#343940] rounded space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.6px] m-0">Geometry Inspector</h2>
          <span className="font-mono text-[10px] px-2 py-0.5 border border-[#4b4133] text-[#e9ba80] rounded">
            {currentRegion?.id || '—'}
          </span>
        </div>

        <select
          value={selectedRegionId || ''}
          onChange={e => setSelectedRegionId(e.target.value || null)}
          className="w-full bg-[#121518] border border-[#343940] rounded px-2 py-1.5 text-xs text-[#e7e9ed]"
        >
          {regions.map(r => (
            <option key={r.id} value={r.id}>
              {r.id} · {r.name}
            </option>
          ))}
        </select>

        <input
          value={currentRegion?.name || ''}
          onChange={e => currentRegion && updateRegion(currentRegion.id, { name: e.target.value })}
          disabled={!currentRegion}
          placeholder="Region name"
          className="w-full bg-[#121518] border border-[#343940] rounded px-2.5 py-1.5 text-xs text-[#e7e9ed]"
        />

        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={() => setBoundaryType('outer')}
            className={`py-1 rounded text-[11px] border ${
              boundaryType === 'outer' ? 'bg-[#20312f] border-[#83ded0] text-[#83ded0]' : 'bg-[#121518] border-[#343940]'
            }`}
          >
            Outer Contour
          </button>
          <button
            onClick={() => setBoundaryType('inner')}
            className={`py-1 rounded text-[11px] border ${
              boundaryType === 'inner' ? 'bg-[#20312f] border-[#b3db83] text-[#b3db83]' : 'bg-[#121518] border-[#343940]'
            }`}
          >
            Inner Guide
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <div className="p-2 bg-[#121518] border border-[#343940] rounded">
            <strong className="font-mono text-xs block">{activePoints.length}</strong>
            <span className="text-[#a4adb8] text-[10px]">Vertices</span>
          </div>
          <div className="p-2 bg-[#121518] border border-[#343940] rounded">
            <strong className="font-mono text-xs block">{(polygonAreaNormalized(activePoints) * 100).toFixed(1)}%</strong>
            <span className="text-[#a4adb8] text-[10px]">Canvas area</span>
          </div>
          <div className="p-2 bg-[#121518] border border-[#343940] rounded">
            <strong className="font-mono text-xs block">{Math.round(perimPx)} px</strong>
            <span className="text-[#a4adb8] text-[10px]">{perimMm ? `${perimMm.toFixed(0)} mm path` : 'Path length'}</span>
          </div>
          <div className="p-2 bg-[#121518] border border-[#343940] rounded flex items-center justify-between">
            <div>
              <strong className="font-mono text-xs block">{winding}</strong>
              <span className="text-[#a4adb8] text-[10px]">Winding</span>
            </div>
            {currentRegion && activePoints.length >= 3 && (
              <button
                onClick={() =>
                  updateRegion(currentRegion.id, { [boundaryType]: reversePolygon(activePoints) }, 'Flip winding direction')
                }
                className="px-1.5 py-0.5 bg-[#25292f] border border-[#343940] rounded text-[9px] hover:border-[#83ded0]"
              >
                Flip
              </button>
            )}
          </div>
        </div>

        <div className="text-[10px] font-mono text-[#a4adb8]">Bounds: {boundsLabel}</div>

        <div
          className={`p-2 rounded border text-[11px] ${
            validation.valid
              ? 'bg-[#172b28] border-[#3c625b] text-[#b3db83]'
              : 'bg-[#29251f] border-[#62533d] text-[#e9ba80]'
          }`}
        >
          {validation.valid ? '✓ Valid closed non-self-intersecting polygon' : validation.issues.join(' ')}
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            data-testid="btn-verify-region"
            aria-label="Verify selected region boundary"
            onClick={() => currentRegion && verifyRegion(currentRegion.id)}
            disabled={!currentRegion || !validation.valid}
            className="py-1.5 bg-[#83ded0] text-[#10211e] font-bold rounded text-[11px] disabled:opacity-40"
          >
            {currentRegion?.verified ? '↶ Unverify' : '✓ Verify Region'}
          </button>
          <button
            data-testid="btn-delete-region"
            aria-label="Delete selected region"
            onClick={() => currentRegion && deleteRegion(currentRegion.id)}
            disabled={!currentRegion}
            className="py-1.5 bg-[#25292f] border border-[#343940] rounded hover:border-[#e9ba80] text-[11px] disabled:opacity-40"
          >
            Delete Region
          </button>
        </div>
      </div>

      {/* Editable Coordinate Table */}
      <div className="p-3 bg-[#15181c] border border-[#343940] rounded">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.6px] m-0">Coordinates</h2>
          <select
            value={coordsUnits}
            onChange={e => setCoordsUnits(e.target.value as 'px' | 'norm')}
            className="bg-[#121518] border border-[#343940] rounded px-2 py-0.5 text-[10px]"
          >
            <option value="px">Pixels</option>
            <option value="norm">Normalized</option>
          </select>
        </div>
        <div className="max-h-[160px] overflow-y-auto">
          <table className="w-full font-mono text-[10px]">
            <thead>
              <tr className="bg-[#191c20] text-[#a4adb8]">
                <th className="p-1 text-left">PT</th>
                <th className="p-1 text-left">X</th>
                <th className="p-1 text-left">Y</th>
              </tr>
            </thead>
            <tbody>
              {activePoints.map(([x, y], i) => (
                <tr
                  key={i}
                  onClick={() => setGeometrySettings({ selectedVertexIndex: i })}
                  className={`border-b border-[#343940] cursor-pointer ${
                    geometrySettings.selectedVertexIndex === i ? 'bg-[#20312f]' : ''
                  }`}
                >
                  <td className="p-1 text-[#83ded0]">{String(i + 1).padStart(2, '0')}</td>
                  <td className="p-1">
                    <input
                      type="number"
                      step={coordsUnits === 'px' ? 1 : 0.001}
                      value={coordsUnits === 'px' ? Math.round(x * width) : +x.toFixed(4)}
                      onChange={e => updatePointCell(i, 0, e.target.value)}
                      className="w-full bg-[#121518] border border-[#343940] rounded px-1 py-0.5 text-[10px]"
                    />
                  </td>
                  <td className="p-1">
                    <input
                      type="number"
                      step={coordsUnits === 'px' ? 1 : 0.001}
                      value={coordsUnits === 'px' ? Math.round(y * height) : +y.toFixed(4)}
                      onChange={e => updatePointCell(i, 1, e.target.value)}
                      className="w-full bg-[#121518] border border-[#343940] rounded px-1 py-0.5 text-[10px]"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
