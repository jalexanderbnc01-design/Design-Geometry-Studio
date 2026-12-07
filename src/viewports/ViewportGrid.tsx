import React, { useRef, useState } from 'react';
import { Maximize2, Minimize2, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import { useProject } from '../store/ProjectContext';
import { RegionPoint, ViewportLayoutMode, ViewportMode } from '../types/dgs';
import {
  clamp01,
  douglasPeucker,
  edgeLengthMm,
  offsetPolygon,
  pointsToSmoothSvgPath,
  snapPointToGrid,
  snapPointToVertices
} from '../utilities/geometryMath';
import { Spatial3DViewport } from './Spatial3DViewport';

const WORKSPACE_TITLES: Record<string, { num: string; title: string; desc: string }> = {
  import: { num: '01 / TEMPLATE STUDIO', title: 'Template & Image Analysis', desc: 'Import templates, tune thresholding/edge filters, and compare processed contours.' },
  geometry: { num: '02 / GEOMETRY STUDIO', title: 'Boundary Reconstruction CAD', desc: 'Precision vertex, Bézier, pen, offset, boolean, and measurement tools.' },
  vector: { num: '03 / VECTOR STUDIO', title: 'SVG Path & Curve Reconstruction', desc: 'Configure vectorization, curve fitting, spline smoothing, and node reduction.' },
  pattern: { num: '04 / PATTERN STUDIO', title: 'Pattern & Grading Specifications', desc: 'Manage body measurements, grain lines, seam allowances, and pattern notches.' },
  artwork: { num: '05 / ARTWORK STUDIO', title: 'Multi-Layer Artwork Compositing', desc: 'Transform, blend, adjust color, tile, and clip artwork within closed panels.' },
  'ai-design': { num: '06 / AI DESIGN STUDIO', title: 'ControlNet & Mask Workflow', desc: 'Configure prompts, masks, and conditioning assets for ComfyUI pipelines.' },
  'studio-3d': { num: '07 / 3D STUDIO', title: 'Spatial Garment Panel Staging', desc: 'Inspect projected panels in 3D space with camera presets, gizmos, and UV preview.' },
  sewing: { num: '08 / SEWING STUDIO', title: 'Seam Pairing & Stitch Calibration', desc: 'Click edges directly on the canvas to pair panel seams and verify length deltas.' },
  simulation: { num: '09 / SIMULATION STUDIO', title: 'Cloth Physics Configuration', desc: 'Calibrate fabric GSM, stiffness, damping, and collision bounds for Blender.' },
  blender: { num: '10 / BLENDER BRIDGE', title: 'Interchange & .slategarment Export', desc: 'Inspect UV layout readiness and bundle normalized CAD packages for Blender.' },
  production: { num: '11 / PRODUCTION STUDIO', title: 'Print Validation & Final Output', desc: 'Review DPI density, bleed/safe guides, and export vector/mask/artwork files.' }
};

export function ViewportGrid() {
  const {
    surface,
    source,
    width,
    height,
    physicalW,
    physicalH,
    regions,
    selectedRegionId,
    setSelectedRegionId,
    boundaryType,
    updateRegion,
    addRegion,
    pushHistory,
    showImage,
    showOuter,
    showInner,
    showPoints,
    showGrid,
    showLabels,
    showArt,
    overlayOpacity,
    artworkLayers,
    templateProcessing,
    processedPreviewUrl,
    edgePreviewUrl,
    geometrySettings,
    setGeometrySettings,
    vectorSettings,
    patternSettings,
    sewingSettings,
    setSewingSettings,
    seams,
    productionSettings,
    workspace,
    viewportLayout,
    setViewportLayout,
    viewportModes,
    setViewportMode,
    activeViewportIndex,
    setActiveViewportIndex,
    isCanvasExpanded,
    setIsCanvasExpanded,
    cursorNorm,
    setCursorNorm,
    notify
  } = useProject();

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [drawingPoints, setDrawingPoints] = useState<RegionPoint[]>([]);
  const [dragState, setDragState] = useState<{
    regionId: string;
    boundary: 'outer' | 'inner';
    vertexIdx: number;
    hasRecordedHistory: boolean;
  } | null>(null);
  const panDragRef = useRef<{ startX: number; startY: number; panX: number; panY: number } | null>(null);

  const layouts: ViewportLayoutMode[] = ['single', 'dual', 'quad'];
  const activeCells = viewportLayout === 'single' ? 1 : viewportLayout === 'dual' ? 2 : 4;
  const headerInfo = WORKSPACE_TITLES[workspace] || WORKSPACE_TITLES.geometry;

  const clientToNorm = (e: React.PointerEvent<SVGSVGElement>): RegionPoint => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = clamp01((e.clientX - rect.left) / Math.max(1, rect.width));
    const y = clamp01((e.clientY - rect.top) / Math.max(1, rect.height));
    return [+x.toFixed(4), +y.toFixed(4)];
  };

  const applySnap = (pt: RegionPoint, excludeRegion: string | null, excludeIdx: number | null): RegionPoint => {
    let out = pt;
    if (geometrySettings.snapToGrid) {
      out = snapPointToGrid(out, width, height, geometrySettings.gridSizePx);
    }
    if (geometrySettings.snapToVertex) {
      out = snapPointToVertices(out, regions, excludeRegion, excludeIdx, 0.015);
    }
    return out;
  };

  const finishDrawingPolygon = () => {
    if (drawingPoints.length < 3) {
      notify('Need at least 3 points to close region');
      setDrawingPoints([]);
      return;
    }
    const simplified = douglasPeucker(drawingPoints, 0.002);
    addRegion({
      name: `Drawn Region ${regions.length + 1}`,
      outer: simplified,
      source: geometrySettings.activeTool === 'bezier-pen' ? 'Manual Bézier pen' : 'Manual pen outline'
    });
    setDrawingPoints([]);
    setGeometrySettings({ activeTool: 'select' });
  };

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button === 1 || (e.button === 0 && e.altKey)) {
      panDragRef.current = { startX: e.clientX, startY: e.clientY, panX: pan.x, panY: pan.y };
      return;
    }

    const rawPt = clientToNorm(e);
    const pt = applySnap(rawPt, null, null);

    // Measure Tool
    if (geometrySettings.activeTool === 'measure') {
      if (!geometrySettings.measureStart || (geometrySettings.measureStart && geometrySettings.measureEnd)) {
        setGeometrySettings({ measureStart: pt, measureEnd: null });
      } else {
        setGeometrySettings({ measureEnd: pt });
      }
      return;
    }

    // Pen / Bezier Pen
    if (geometrySettings.activeTool === 'pen' || geometrySettings.activeTool === 'bezier-pen') {
      if (drawingPoints.length >= 3) {
        const first = drawingPoints[0];
        if (Math.hypot(pt[0] - first[0], pt[1] - first[1]) < 0.02) {
          finishDrawingPolygon();
          return;
        }
      }
      setDrawingPoints(prev => [...prev, pt]);
      return;
    }

    // Add Anchor on nearest edge of selected region
    if (geometrySettings.activeTool === 'add-anchor' && selectedRegionId) {
      const target = regions.find(r => r.id === selectedRegionId);
      if (target) {
        const pts = target[boundaryType];
        if (pts.length >= 2) {
          let bestIdx = 0;
          let bestDist = Infinity;
          for (let i = 0; i < pts.length; i++) {
            const a = pts[i];
            const b = pts[(i + 1) % pts.length];
            const mid: RegionPoint = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
            const d = Math.hypot(pt[0] - mid[0], pt[1] - mid[1]);
            if (d < bestDist) {
              bestDist = d;
              bestIdx = i + 1;
            }
          }
          const updated = [...pts];
          updated.splice(bestIdx, 0, pt);
          updateRegion(target.id, { [boundaryType]: updated }, 'Insert anchor vertex');
          notify(`Inserted anchor point at #${bestIdx + 1}`);
        }
      }
    }
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (panDragRef.current) {
      setPan({
        x: panDragRef.current.panX + (e.clientX - panDragRef.current.startX),
        y: panDragRef.current.panY + (e.clientY - panDragRef.current.startY)
      });
      return;
    }

    const rawPt = clientToNorm(e);
    setCursorNorm(rawPt);

    if (dragState) {
      const target = regions.find(r => r.id === dragState.regionId);
      if (!target) return;
      if (!dragState.hasRecordedHistory) {
        pushHistory(`Drag vertex #${dragState.vertexIdx + 1} (${target.id})`);
        setDragState(prev => (prev ? { ...prev, hasRecordedHistory: true } : null));
      }
      const snapped = applySnap(rawPt, dragState.regionId, dragState.vertexIdx);
      const pts = [...target[dragState.boundary]];
      pts[dragState.vertexIdx] = snapped;
      updateRegion(target.id, { [dragState.boundary]: pts });
    }
  };

  const handleSvgPointerUp = () => {
    panDragRef.current = null;
    if (dragState) {
      setDragState(null);
    }
  };

  const handleEdgeClick = (panelId: string, edgeIndex: number, e: React.MouseEvent) => {
    if (workspace !== 'sewing') return;
    e.stopPropagation();
    const clicked = { panel: panelId, edge: edgeIndex };
    if (!sewingSettings.selectedEdge) {
      setSewingSettings({ selectedEdge: clicked });
      notify(`Selected Edge A: ${panelId} #${edgeIndex + 1}. Click another edge to stage Seam B.`);
    } else if (sewingSettings.selectedEdge.panel === panelId && sewingSettings.selectedEdge.edge === edgeIndex) {
      setSewingSettings({ selectedEdge: null, pendingPartnerEdge: null });
    } else {
      setSewingSettings({ pendingPartnerEdge: clicked });
      notify(`Partner Edge B staged: ${panelId} #${edgeIndex + 1}. Click "Pair Edges" in Sewing Inspector.`);
    }
  };

  const renderViewportContent = (mode: ViewportMode, index: number) => {
    if (mode === 'spatial-3d') {
      return <Spatial3DViewport zoom={zoom} />;
    }

    const isMask = mode === 'mask';
    const isControl = mode === 'controlnet';
    const isPattern = mode === 'pattern';
    const isUv = mode === 'uv';
    const isVector = mode === 'vector';
    const isArtwork = mode === 'artwork';
    const isTemplate = mode === 'template';

    // Template processed/compare image
    const showCompareSplit = isTemplate && templateProcessing.previewProcessed && processedPreviewUrl;
    const baseImgUrl =
      isTemplate && templateProcessing.showDetectionPreview && edgePreviewUrl
        ? edgePreviewUrl
        : source;

    const polyStr = (pts: RegionPoint[]) => pts.map(([x, y]) => `${x * width},${y * height}`).join(' ');

    // Measure calculation
    let measureLabel = '';
    if (geometrySettings.measureStart && geometrySettings.measureEnd) {
      const { value, unit } = edgeLengthMm(
        geometrySettings.measureStart,
        geometrySettings.measureEnd,
        physicalW,
        physicalH,
        width,
        height
      );
      const dx = (geometrySettings.measureEnd[0] - geometrySettings.measureStart[0]) * width;
      const dy = (geometrySettings.measureEnd[1] - geometrySettings.measureStart[1]) * height;
      const deg = ((Math.atan2(dy, dx) * 180) / Math.PI).toFixed(1);
      measureLabel = `${value.toFixed(1)} ${unit} (${deg}°)`;
    }

    const allowanceNormX = physicalW > 0 ? patternSettings.defaultAllowanceMm / physicalW : 0.012;
    const allowanceNormY = physicalH > 0 ? patternSettings.defaultAllowanceMm / physicalH : 0.012;

    return (
      <div
        className="flex-1 relative overflow-auto flex items-center justify-center p-5 cad-canvas-bg"
        onWheel={e => {
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            setZoom(z => Math.max(0.3, Math.min(4, +(z - e.deltaY * 0.001).toFixed(2))));
          }
        }}
      >
        <div
          className={`relative shadow-2xl transition-shadow ${
            isMask || isControl || isUv ? 'bg-[#0b0d10]' : 'bg-white'
          }`}
          style={{
            width: Math.max(220, width * 0.29 * zoom),
            height: Math.max(160, height * 0.29 * zoom),
            transform: `translate(${pan.x}px, ${pan.y}px)`
          }}
        >
          {/* Base Template Image */}
          {!isMask && !isControl && !isUv && (showImage || isTemplate) && (
            <img
              src={baseImgUrl}
              alt="Template"
              className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none"
            />
          )}

          {/* Template Studio Processed Comparison Split Overlay */}
          {showCompareSplit && processedPreviewUrl && (
            <div
              className="absolute inset-0 overflow-hidden pointer-events-none border-r-2 border-[#83ded0]"
              style={{ width: `${templateProcessing.compareSplit}%` }}
            >
              <img
                src={templateProcessing.showDetectionPreview && edgePreviewUrl ? edgePreviewUrl : processedPreviewUrl}
                alt="Processed template"
                className="w-full h-full object-contain"
                style={{
                  width: Math.max(220, width * 0.29 * zoom),
                  maxWidth: 'none',
                  height: Math.max(160, height * 0.29 * zoom)
                }}
              />
            </div>
          )}

          {/* Multi-layer Artwork Rendering with SVG Region Clipping */}
          {showArt && (isArtwork || workspace === 'artwork' || workspace === 'production') && artworkLayers.length > 0 && (
            <svg viewBox={`0 0 ${width} ${height}`} className="absolute inset-0 w-full h-full pointer-events-none">
              <defs>
                <clipPath id={`artworkRegionClip-${index}`}>
                  {regions
                    .filter(r => r.outer.length >= 3)
                    .map(r => (
                      <polygon key={r.id} points={polyStr(r.outer)} />
                    ))}
                </clipPath>
              </defs>
              {artworkLayers.map(layer => {
                if (!layer.visible) return null;
                const cx = width / 2 + (layer.x / 100) * width;
                const cy = height / 2 + (layer.y / 100) * height;
                const transform = `translate(${cx}, ${cy}) rotate(${layer.rotation}) scale(${layer.scale / 100})`;
                const filterStyle = `brightness(${layer.brightness}%) contrast(${layer.contrast}%) saturate(${layer.saturation}%) hue-rotate(${layer.hue}deg)`;
                return (
                  <g
                    key={layer.id}
                    clipPath={layer.clipToRegions && regions.length > 0 ? `url(#artworkRegionClip-${index})` : undefined}
                    style={{
                      opacity: layer.opacity / 100,
                      mixBlendMode: layer.blendMode === 'source-over' ? 'normal' : layer.blendMode,
                      filter: filterStyle
                    }}
                  >
                    <g transform={transform}>
                      {layer.type === 'image' && layer.url && (
                        <image
                          href={layer.url}
                          x={-width / 2}
                          y={-height / 2}
                          width={width}
                          height={height}
                          preserveAspectRatio={
                            layer.fit === 'contain' ? 'xMidYMid meet' : layer.fit === 'cover' ? 'xMidYMid slice' : 'none'
                          }
                        />
                      )}
                      {layer.type === 'text' && (
                        <text
                          x={0}
                          y={0}
                          textAnchor="middle"
                          dominantBaseline="middle"
                          fill={layer.textColor || '#83ded0'}
                          fontSize={layer.fontSize || 80}
                          fontWeight="bold"
                        >
                          {layer.textContent || 'XELIME'}
                        </text>
                      )}
                      {layer.type === 'vector' &&
                        (layer.shapeKind === 'circle' ? (
                          <circle
                            cx={0}
                            cy={0}
                            r={Math.min(width, height) * 0.2}
                            fill="rgba(131,222,208,0.22)"
                            stroke={layer.textColor || '#83ded0'}
                            strokeWidth={6}
                          />
                        ) : (
                          <rect
                            x={-width * 0.16}
                            y={-height * 0.16}
                            width={width * 0.32}
                            height={height * 0.32}
                            fill="rgba(131,222,208,0.22)"
                            stroke={layer.textColor || '#83ded0'}
                            strokeWidth={6}
                          />
                        ))}
                    </g>
                  </g>
                );
              })}
            </svg>
          )}

          {/* CAD Vector / Geometry / Mask / Pattern / UV Overlay SVG */}
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="absolute inset-0 w-full h-full overflow-visible touch-none"
            style={{ opacity: overlayOpacity / 100 }}
            onPointerDown={handleSvgPointerDown}
            onPointerMove={handleSvgPointerMove}
            onPointerUp={handleSvgPointerUp}
            onDoubleClick={() => {
              if (geometrySettings.activeTool === 'pen' || geometrySettings.activeTool === 'bezier-pen') {
                finishDrawingPolygon();
              }
            }}
          >
            {/* Grid Lines */}
            {(showGrid || isUv || geometrySettings.snapToGrid) && (
              <g stroke={isUv ? '#32404a' : '#58aab9'} strokeWidth="1.5" strokeDasharray={isUv ? 'none' : '6 6'} opacity="0.45">
                {Array.from({ length: 10 }).map((_, gi) => (
                  <React.Fragment key={gi}>
                    <line x1={(gi / 10) * width} y1={0} x2={(gi / 10) * width} y2={height} />
                    <line x1={0} y1={(gi / 10) * height} x2={width} y2={(gi / 10) * height} />
                  </React.Fragment>
                ))}
              </g>
            )}

            {/* Print Bleed & Safe Area Guides */}
            {productionSettings.showPrintGuides && (workspace === 'production' || isPattern) && physicalW > 0 && physicalH > 0 && (
              <g pointerEvents="none">
                <rect
                  x={(productionSettings.bleedMm / physicalW) * width}
                  y={(productionSettings.bleedMm / physicalH) * height}
                  width={width - ((productionSettings.bleedMm * 2) / physicalW) * width}
                  height={height - ((productionSettings.bleedMm * 2) / physicalH) * height}
                  fill="none"
                  stroke="#e9ba80"
                  strokeWidth="3"
                  strokeDasharray="10 6"
                />
                <rect
                  x={(productionSettings.safeAreaMm / physicalW) * width}
                  y={(productionSettings.safeAreaMm / physicalH) * height}
                  width={width - ((productionSettings.safeAreaMm * 2) / physicalW) * width}
                  height={height - ((productionSettings.safeAreaMm * 2) / physicalH) * height}
                  fill="none"
                  stroke="#b3db83"
                  strokeWidth="2.5"
                  strokeDasharray="6 6"
                />
              </g>
            )}

            {/* Regions */}
            {regions.map(r => {
              const isSel = r.id === selectedRegionId;
              const smoothing = isVector && vectorSettings.curveFitting === 'spline' ? vectorSettings.splineSmoothing : 0;
              const outerPath = pointsToSmoothSvgPath(r.outer, width, height, smoothing, true);
              const allowancePts =
                (isPattern || workspace === 'sewing') && (patternSettings.showSeamAllowance || sewingSettings.showAllowanceOverlay)
                  ? offsetPolygon(r.outer, allowanceNormX, allowanceNormY)
                  : [];

              return (
                <g
                  key={r.id}
                  onClick={e => {
                    if (geometrySettings.activeTool === 'select' || geometrySettings.activeTool === 'direct-select') {
                      e.stopPropagation();
                      setSelectedRegionId(r.id);
                    }
                  }}
                  className="cursor-pointer"
                >
                  {/* Seam Allowance Offset Outline */}
                  {allowancePts.length >= 3 && (
                    <polygon
                      points={polyStr(allowancePts)}
                      fill="none"
                      stroke="#e9ba80"
                      strokeWidth="2.2"
                      strokeDasharray="10 6"
                    />
                  )}

                  {/* Outer Contour */}
                  {showOuter && r.outer.length >= 3 && (
                    <path
                      d={outerPath}
                      fill={
                        isMask
                          ? '#ffffff'
                          : isControl
                          ? 'rgba(131,222,208,0.08)'
                          : isSel
                          ? 'rgba(54,216,191,0.18)'
                          : 'rgba(54,216,191,0.04)'
                      }
                      stroke={isMask ? '#ffffff' : isControl ? '#ffffff' : isSel ? '#83ded0' : '#4ddacc'}
                      strokeWidth={isSel ? 4 : 2.5}
                    />
                  )}

                  {/* Sewing Edge Segments (Interactive in Sewing Workspace) */}
                  {workspace === 'sewing' &&
                    r.outer.map((pt, ei) => {
                      const next = r.outer[(ei + 1) % r.outer.length];
                      const isEdgeA = sewingSettings.selectedEdge?.panel === r.id && sewingSettings.selectedEdge?.edge === ei;
                      const isEdgeB =
                        sewingSettings.pendingPartnerEdge?.panel === r.id && sewingSettings.pendingPartnerEdge?.edge === ei;
                      return (
                        <line
                          key={ei}
                          x1={pt[0] * width}
                          y1={pt[1] * height}
                          x2={next[0] * width}
                          y2={next[1] * height}
                          stroke={isEdgeA ? '#e9ba80' : isEdgeB ? '#b3db83' : 'transparent'}
                          strokeWidth={isEdgeA || isEdgeB ? 8 : 14}
                          strokeLinecap="round"
                          onClick={ev => handleEdgeClick(r.id, ei, ev)}
                        />
                      );
                    })}

                  {/* Inner Guide */}
                  {showInner && !isMask && r.inner.length >= 3 && (
                    <polygon
                      points={polyStr(r.inner)}
                      fill="none"
                      stroke="#b3db83"
                      strokeWidth="2"
                      strokeDasharray="8 6"
                    />
                  )}

                  {/* Pattern Grain Arrow & Notches */}
                  {(isPattern || workspace === 'pattern') && r.outer.length >= 3 && (
                    <g pointerEvents="none">
                      {patternSettings.showGrainLines && (() => {
                        const cx = (r.outer.reduce((s, p) => s + p[0], 0) / r.outer.length) * width;
                        const cy = (r.outer.reduce((s, p) => s + p[1], 0) / r.outer.length) * height;
                        const rad = ((r.pattern?.grain ?? 90) * Math.PI) / 180;
                        const len = Math.min(width, height) * 0.09;
                        const dx = Math.cos(rad) * len;
                        const dy = Math.sin(rad) * len;
                        return (
                          <g stroke="#e9ba80" strokeWidth="3">
                            <line x1={cx - dx} y1={cy - dy} x2={cx + dx} y2={cy + dy} />
                            <circle cx={cx + dx} cy={cy + dy} r={5} fill="#e9ba80" />
                          </g>
                        );
                      })()}
                      {patternSettings.showNotches &&
                        (r.notches || []).map(n => {
                          const a = r.outer[n.edgeIndex % r.outer.length];
                          const b = r.outer[(n.edgeIndex + 1) % r.outer.length];
                          if (!a || !b) return null;
                          const nx = (a[0] + (b[0] - a[0]) * n.t) * width;
                          const ny = (a[1] + (b[1] - a[1]) * n.t) * height;
                          return <circle key={n.id} cx={nx} cy={ny} r={7} fill="#e9ba80" stroke="#141619" strokeWidth="2" />;
                        })}
                    </g>
                  )}

                  {/* Editable Vertices */}
                  {showPoints &&
                    !isMask &&
                    (isSel || geometrySettings.activeTool === 'direct-select') &&
                    r[boundaryType].map(([x, y], idx) => {
                      const isActivePt = isSel && geometrySettings.selectedVertexIndex === idx;
                      return (
                        <circle
                          key={idx}
                          cx={x * width}
                          cy={y * height}
                          r={isActivePt ? 10 : 7}
                          fill={isActivePt ? '#e9ba80' : '#bf98f2'}
                          stroke="#181224"
                          strokeWidth="2.5"
                          className="cursor-move"
                          onPointerDown={ev => {
                            ev.stopPropagation();
                            if (geometrySettings.activeTool === 'delete-anchor') {
                              const pts = r[boundaryType];
                              if (pts.length <= 3) {
                                notify('Minimum 3 vertices required for closed polygon');
                                return;
                              }
                              const nextPts = pts.filter((_, i) => i !== idx);
                              updateRegion(r.id, { [boundaryType]: nextPts }, `Delete anchor #${idx + 1}`);
                              return;
                            }
                            setSelectedRegionId(r.id);
                            setGeometrySettings({ selectedVertexIndex: idx });
                            setDragState({ regionId: r.id, boundary: boundaryType, vertexIdx: idx, hasRecordedHistory: false });
                          }}
                        />
                      );
                    })}

                  {/* Region Labels */}
                  {showLabels && !isMask && r.outer.length > 0 && (
                    <text
                      x={r.outer[0][0] * width}
                      y={r.outer[0][1] * height - 14}
                      fill={r.verified ? '#b3db83' : '#83ded0'}
                      fontSize="24"
                      fontFamily="monospace"
                      fontWeight="bold"
                      pointerEvents="none"
                    >
                      {r.id} · {r.name}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Seam Bridge Connection Lines */}
            {(workspace === 'sewing' || sewingSettings.showSeamLines) &&
              seams.map(s => {
                const regA = regions.find(r => r.id === s.a.panel);
                const regB = regions.find(r => r.id === s.b.panel);
                if (!regA || !regB || !regA.outer.length || !regB.outer.length) return null;
                const a1 = regA.outer[s.a.edge % regA.outer.length];
                const a2 = regA.outer[(s.a.edge + 1) % regA.outer.length];
                const b1 = regB.outer[s.b.edge % regB.outer.length];
                const b2 = regB.outer[(s.b.edge + 1) % regB.outer.length];
                const mx1 = ((a1[0] + a2[0]) / 2) * width;
                const my1 = ((a1[1] + a2[1]) / 2) * height;
                const mx2 = ((b1[0] + b2[0]) / 2) * width;
                const my2 = ((b1[1] + b2[1]) / 2) * height;
                return (
                  <g key={s.id} pointerEvents="none">
                    <line x1={mx1} y1={my1} x2={mx2} y2={my2} stroke="#e9ba80" strokeWidth="3" strokeDasharray="10 6" />
                    <circle cx={mx1} cy={my1} r={6} fill="#e9ba80" />
                    <circle cx={mx2} cy={my2} r={6} fill="#b3db83" />
                  </g>
                );
              })}

            {/* Pen Drawing Ghost Polygon */}
            {drawingPoints.length > 0 && (
              <g pointerEvents="none">
                <polyline
                  points={drawingPoints.map(([x, y]) => `${x * width},${y * height}`).join(' ')}
                  fill="rgba(131,222,208,0.12)"
                  stroke="#e9ba80"
                  strokeWidth="3"
                  strokeDasharray="8 4"
                />
                {drawingPoints.map(([x, y], i) => (
                  <circle key={i} cx={x * width} cy={y * height} r={8} fill={i === 0 ? '#b3db83' : '#e9ba80'} />
                ))}
              </g>
            )}

            {/* Measure Tool Overlay */}
            {geometrySettings.measureStart && (
              <g pointerEvents="none">
                <circle
                  cx={geometrySettings.measureStart[0] * width}
                  cy={geometrySettings.measureStart[1] * height}
                  r={8}
                  fill="#e9ba80"
                />
                {geometrySettings.measureEnd && (
                  <>
                    <line
                      x1={geometrySettings.measureStart[0] * width}
                      y1={geometrySettings.measureStart[1] * height}
                      x2={geometrySettings.measureEnd[0] * width}
                      y2={geometrySettings.measureEnd[1] * height}
                      stroke="#e9ba80"
                      strokeWidth="3"
                    />
                    <circle
                      cx={geometrySettings.measureEnd[0] * width}
                      cy={geometrySettings.measureEnd[1] * height}
                      r={8}
                      fill="#83ded0"
                    />
                    <text
                      x={((geometrySettings.measureStart[0] + geometrySettings.measureEnd[0]) / 2) * width}
                      y={((geometrySettings.measureStart[1] + geometrySettings.measureEnd[1]) / 2) * height - 16}
                      fill="#e9ba80"
                      fontSize="26"
                      fontFamily="monospace"
                      fontWeight="bold"
                      textAnchor="middle"
                    >
                      {measureLabel}
                    </text>
                  </>
                )}
              </g>
            )}
          </svg>
        </div>
      </div>
    );
  };

  return (
    <main className="flex-1 flex flex-col min-w-0 bg-[#14171b]">
      {/* Workspace Header */}
      <div className="px-4 py-2.5 bg-[#1b1e23] border-b border-[#343940] flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[10px] font-mono tracking-[1.4px] text-[#83ded0]">{headerInfo.num}</div>
          <h1 className="text-sm font-semibold text-[#e7e9ed] m-0 truncate">{headerInfo.title}</h1>
          <div className="text-[11px] text-[#a4adb8] truncate">{headerInfo.desc}</div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {layouts.map(l => (
            <button
              key={l}
              data-testid={`viewport-layout-${l}`}
              aria-label={`${l} viewport layout`}
              onClick={() => setViewportLayout(l)}
              className={`px-2 py-1 rounded text-[10px] font-mono uppercase border ${
                viewportLayout === l
                  ? 'border-[#83ded0] bg-[#20312f] text-[#83ded0]'
                  : 'border-[#343940] text-[#a4adb8] hover:text-[#e7e9ed]'
              }`}
            >
              {l}
            </button>
          ))}
          <button
            data-testid="btn-expand-canvas"
            aria-label={isCanvasExpanded ? 'Restore sidebars' : 'Expand canvas workspace'}
            onClick={() => setIsCanvasExpanded(!isCanvasExpanded)}
            title={isCanvasExpanded ? 'Restore sidebars' : 'Expand canvas workspace'}
            className="p-1.5 rounded border border-[#343940] bg-[#15181b] text-[#a4adb8] hover:border-[#83ded0] hover:text-[#83ded0]"
          >
            {isCanvasExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
          <span className="font-mono text-[10px] px-2 py-1 rounded border border-[#343940] bg-[#15181b] text-[#83ded0]">
            {surface.toUpperCase()}
          </span>
        </div>
      </div>

      {/* Context-Sensitive Quick Toolbar */}
      <div className="flex flex-wrap items-center gap-1.5 px-3 py-1.5 bg-[#1a1e22] border-b border-[#343940] text-xs">
        <button
          data-testid="tool-btn-select"
          aria-label="Select tool"
          onClick={() => setGeometrySettings({ activeTool: 'select' })}
          className={`px-2 py-1 rounded border text-[11px] ${
            geometrySettings.activeTool === 'select'
              ? 'bg-[#28433f] border-[#47726c] text-[#83ded0]'
              : 'border-[#343940] text-[#a4adb8]'
          }`}
        >
          ↖ Select
        </button>
        <button
          data-testid="tool-btn-direct-select"
          aria-label="Direct vertex edit tool"
          onClick={() => setGeometrySettings({ activeTool: 'direct-select' })}
          className={`px-2 py-1 rounded border text-[11px] ${
            geometrySettings.activeTool === 'direct-select'
              ? 'bg-[#28433f] border-[#47726c] text-[#83ded0]'
              : 'border-[#343940] text-[#a4adb8]'
          }`}
        >
          ◇ Direct Edit
        </button>
        <button
          data-testid="tool-btn-pen"
          aria-label="Pen polygon tool"
          onClick={() => {
            setDrawingPoints([]);
            setGeometrySettings({ activeTool: 'pen' });
          }}
          className={`px-2 py-1 rounded border text-[11px] ${
            geometrySettings.activeTool === 'pen' || geometrySettings.activeTool === 'bezier-pen'
              ? 'bg-[#28433f] border-[#47726c] text-[#83ded0]'
              : 'border-[#343940] text-[#a4adb8]'
          }`}
        >
          ＋ Pen
        </button>
        <button
          data-testid="tool-btn-measure"
          aria-label="Measure distance tool"
          onClick={() => setGeometrySettings({ activeTool: 'measure' })}
          className={`px-2 py-1 rounded border text-[11px] ${
            geometrySettings.activeTool === 'measure'
              ? 'bg-[#28433f] border-[#47726c] text-[#83ded0]'
              : 'border-[#343940] text-[#a4adb8]'
          }`}
        >
          📏 Measure
        </button>
        {drawingPoints.length > 0 && (
          <button
            data-testid="btn-close-outline"
            aria-label="Close polygon outline"
            onClick={finishDrawingPolygon}
            className="px-2 py-1 rounded bg-[#83ded0] text-[#10211e] font-bold text-[11px]"
          >
            ✓ Close Outline ({drawingPoints.length})
          </button>
        )}

        <div className="h-4 border-l border-[#343940] mx-1" />

        <button
          data-testid="btn-zoom-out"
          aria-label="Zoom out canvas"
          onClick={() => setZoom(z => Math.max(0.3, +(z - 0.2).toFixed(2)))}
          className="p-1 border border-[#343940] rounded hover:border-[#83ded0]"
          title="Zoom out"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <span data-testid="zoom-level" className="font-mono text-[11px] text-[#a4adb8] min-w-[38px] text-center">{Math.round(zoom * 100)}%</span>
        <button
          data-testid="btn-zoom-in"
          aria-label="Zoom in canvas"
          onClick={() => setZoom(z => Math.min(4, +(z + 0.2).toFixed(2)))}
          className="p-1 border border-[#343940] rounded hover:border-[#83ded0]"
          title="Zoom in"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <button
          data-testid="btn-zoom-fit"
          aria-label="Reset viewport zoom and pan"
          onClick={() => {
            setZoom(1);
            setPan({ x: 0, y: 0 });
          }}
          className="px-2 py-0.5 border border-[#343940] rounded hover:border-[#83ded0] text-[11px] flex items-center gap-1"
        >
          <RotateCcw className="w-3 h-3" /> Fit
        </button>

        <div className="flex-1" />
        <span className="text-[#a4adb8] font-mono text-[10px]">
          {workspace === 'sewing'
            ? 'Click panel edges to pair seams'
            : `TOOL: ${geometrySettings.activeTool.toUpperCase()} · ALT+DRAG PAN`}
        </span>
      </div>

      {/* Multi-Viewport Grid */}
      <div
        className={`flex-1 grid gap-2 p-2.5 overflow-auto bg-[#111416] ${
          viewportLayout === 'single' ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-2'
        }`}
      >
        {Array.from({ length: activeCells }).map((_, index) => {
          const mode = viewportModes[index] || 'geometry';
          const isFocused = activeViewportIndex === index;
          return (
            <div
              key={index}
              data-testid={`viewport-cell-${index}`}
              onClick={() => setActiveViewportIndex(index)}
              className={`relative flex flex-col bg-[#15181c] border rounded overflow-hidden min-h-[340px] ${
                isFocused && activeCells > 1 ? 'border-[#83ded0]' : 'border-[#343940]'
              }`}
            >
              <div className="flex items-center justify-between px-3 py-1 bg-[#1b1e23] border-b border-[#343940] text-[11px]">
                <span className="font-mono text-[#83ded0]">VIEWPORT #{index + 1}</span>
                <select
                  data-testid={`select-viewport-mode-${index}`}
                  aria-label={`Viewport ${index + 1} display mode`}
                  value={mode}
                  onChange={e => setViewportMode(index, e.target.value as ViewportMode)}
                  className="bg-[#121518] border border-[#343940] rounded px-2 py-0.5 text-[11px] text-[#e7e9ed]"
                >
                  <option value="template">Original template</option>
                  <option value="geometry">Reconstructed geometry</option>
                  <option value="vector">Vector outlines</option>
                  <option value="artwork">Artwork</option>
                  <option value="pattern">Flat pattern</option>
                  <option value="uv">UV layout</option>
                  <option value="spatial-3d">Spatial panel preview</option>
                  <option value="mask">Mask preview</option>
                  <option value="controlnet">ControlNet reference</option>
                </select>
              </div>
              {renderViewportContent(mode, index)}
            </div>
          );
        })}
      </div>

      {/* Bottom Coordinate Inspection Bar */}
      <div className="px-4 py-1.5 bg-[#171a1d] border-t border-[#343940] flex flex-wrap items-center justify-between gap-3 text-[11px] font-mono text-[#a4adb8]">
        <span>
          {cursorNorm
            ? `X: ${Math.round(cursorNorm[0] * width)}px (${cursorNorm[0].toFixed(3)})   Y: ${Math.round(cursorNorm[1] * height)}px (${cursorNorm[1].toFixed(3)})`
            : 'X: —   Y: —'}
        </span>
        <span>
          SOURCE {width} × {height} px {physicalW > 0 ? `(${physicalW} × ${physicalH} mm)` : ''}
        </span>
        <span>REGIONS: {regions.length}</span>
        <span>ZOOM: {Math.round(zoom * 100)}%</span>
      </div>
    </main>
  );
}
