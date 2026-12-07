import React, { useRef } from 'react';
import { useProject } from '../store/ProjectContext';
import { polygonBounds, polygonCentroid } from '../utilities/geometryMath';

interface Spatial3DViewportProps {
  zoom: number;
}

export function Spatial3DViewport({ zoom }: Spatial3DViewportProps) {
  const {
    regions,
    studio3DSettings,
    setStudio3DSettings,
    artworkLayers,
    source
  } = useProject();

  const draggingRef = useRef<{ startX: number; startY: number; startYaw: number; startPitch: number } | null>(null);

  const yaw =
    studio3DSettings.cameraPreset === 'front'
      ? 0
      : studio3DSettings.cameraPreset === 'back'
      ? 180
      : studio3DSettings.cameraPreset === 'left'
      ? -90
      : studio3DSettings.cameraPreset === 'right'
      ? 90
      : studio3DSettings.cameraPreset === 'top'
      ? 0
      : studio3DSettings.yaw;

  const pitch =
    studio3DSettings.cameraPreset === 'top'
      ? 85
      : ['front', 'back', 'left', 'right'].includes(studio3DSettings.cameraPreset)
      ? 0
      : studio3DSettings.pitch;

  const yawRad = (yaw * Math.PI) / 180;
  const pitchRad = (pitch * Math.PI) / 180;
  const cosY = Math.cos(yawRad);
  const sinY = Math.sin(yawRad);
  const cosP = Math.cos(pitchRad);
  const sinP = Math.sin(pitchRad);

  const project3D = (x: number, y: number, z: number): { sx: number; sy: number; depth: number } => {
    const rx = x * cosY + z * sinY;
    const rz = -x * sinY + z * cosY;
    const ry = y * cosP - rz * sinP;
    const fz = y * sinP + rz * cosP;

    const scaleBase = 320 * zoom;
    const persp = studio3DSettings.projection === 'perspective' ? 2.6 / (2.6 - fz * 0.45) : 1;
    return {
      sx: 400 + rx * scaleBase * persp,
      sy: 250 + ry * scaleBase * persp,
      depth: fz
    };
  };

  // Floor Grid lines
  const gridLines: { x1: number; y1: number; x2: number; y2: number; major: boolean }[] = [];
  for (let i = -4; i <= 4; i++) {
    const v = i * 0.25;
    const p1 = project3D(-1, 0.56, v);
    const p2 = project3D(1, 0.56, v);
    gridLines.push({ x1: p1.sx, y1: p1.sy, x2: p2.sx, y2: p2.sy, major: i === 0 });
    const q1 = project3D(v, 0.56, -1);
    const q2 = project3D(v, 0.56, 1);
    gridLines.push({ x1: q1.sx, y1: q1.sy, x2: q2.sx, y2: q2.sy, major: i === 0 });
  }

  // Sort panels by projected center depth (painter's algorithm)
  const sortedPanels = regions
    .filter(r => r.outer.length >= 3)
    .map((r, index) => {
      const [cx, cy] = polygonCentroid(r.outer);
      const userOff = studio3DSettings.panelOffsets[r.id] || { x: 0, y: 0, z: 0, rotY: 0, scale: 1 };
      const explodeZ = (index - (regions.length - 1) / 2) * (studio3DSettings.explode / 100);
      const explodeX = (cx - 0.5) * (studio3DSettings.explode / 100) * 1.4;

      const pts3D = r.outer.map(([px, py]) => {
        const lx = (px - cx) * userOff.scale + (cx - 0.5) + explodeX + userOff.x * 0.5;
        const ly = (py - cy) * userOff.scale + (cy - 0.5) + userOff.y * 0.5;
        const lz = explodeZ + userOff.z * 0.5;
        return project3D(lx, ly, lz);
      });

      const avgDepth = pts3D.reduce((s, p) => s + p.depth, 0) / pts3D.length;
      const center2D = project3D(cx - 0.5 + explodeX + userOff.x * 0.5, cy - 0.5 + userOff.y * 0.5, explodeZ + userOff.z * 0.5);
      const bounds = polygonBounds(r.outer);
      return { region: r, pts3D, avgDepth, center2D, bounds };
    })
    .sort((a, b) => a.avgDepth - b.avgDepth);

  // Lighting tint calculation for material mode
  const lightAzRad = (studio3DSettings.lightAzimuth * Math.PI) / 180;
  const lightDot = Math.max(0.25, Math.abs(Math.cos(yawRad - lightAzRad)) * (studio3DSettings.lightIntensity / 100));
  const ambient = studio3DSettings.ambientStrength / 100;
  const shadeFactor = Math.min(1.15, ambient + lightDot * 0.75);

  // Axis Gizmo
  const origin = { sx: 58, sy: 440 };
  const axisLen = 28;
  const axX = project3D(0.1, 0, 0);
  const axY = project3D(0, 0.1, 0);
  const axZ = project3D(0, 0, 0.1);
  const p0 = project3D(0, 0, 0);

  const normAxis = (p: { sx: number; sy: number }) => {
    const dx = p.sx - p0.sx;
    const dy = p.sy - p0.sy;
    const l = Math.hypot(dx, dy) || 1;
    return { x: origin.sx + (dx / l) * axisLen, y: origin.sy + (dy / l) * axisLen };
  };
  const gX = normAxis(axX);
  const gY = normAxis(axY);
  const gZ = normAxis(axZ);

  const activeTextureUrl =
    studio3DSettings.textureSource === 'artwork' && artworkLayers.find(l => l.visible && l.url)?.url
      ? artworkLayers.find(l => l.visible && l.url)!.url
      : studio3DSettings.textureSource === 'template'
      ? source
      : '';

  return (
    <div
      className="flex-1 flex flex-col bg-[#121519] select-none cursor-grab active:cursor-grabbing relative overflow-hidden"
      onPointerDown={e => {
        draggingRef.current = {
          startX: e.clientX,
          startY: e.clientY,
          startYaw: yaw,
          startPitch: pitch
        };
      }}
      onPointerMove={e => {
        if (!draggingRef.current) return;
        const dx = e.clientX - draggingRef.current.startX;
        const dy = e.clientY - draggingRef.current.startY;
        setStudio3DSettings({
          cameraPreset: 'free',
          yaw: Math.max(-180, Math.min(180, Math.round(draggingRef.current.startYaw + dx * 0.45))),
          pitch: Math.max(-85, Math.min(85, Math.round(draggingRef.current.startPitch + dy * 0.35)))
        });
      }}
      onPointerUp={() => {
        draggingRef.current = null;
      }}
      onPointerLeave={() => {
        draggingRef.current = null;
      }}
    >
      {/* Top Blender-like HUD overlay */}
      <div className="absolute top-2.5 left-3 z-10 flex items-center gap-1.5 pointer-events-auto">
        {(['free', 'front', 'back', 'left', 'right', 'top'] as const).map(cam => (
          <button
            key={cam}
            onClick={e => {
              e.stopPropagation();
              setStudio3DSettings({ cameraPreset: cam });
            }}
            className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase border ${
              studio3DSettings.cameraPreset === cam
                ? 'bg-[#20312f] border-[#83ded0] text-[#83ded0]'
                : 'bg-[#1b1e23]/90 border-[#343940] text-[#a4adb8] hover:text-[#e7e9ed]'
            }`}
          >
            {cam}
          </button>
        ))}
        <button
          onClick={e => {
            e.stopPropagation();
            setStudio3DSettings({
              projection: studio3DSettings.projection === 'perspective' ? 'orthographic' : 'perspective'
            });
          }}
          className="px-2 py-0.5 rounded text-[10px] font-mono uppercase border bg-[#1b1e23]/90 border-[#343940] text-[#e9ba80] hover:border-[#83ded0]"
        >
          {studio3DSettings.projection === 'perspective' ? 'PERSP' : 'ORTHO'}
        </button>
      </div>

      <svg viewBox="0 0 800 500" className="w-full flex-1">
        <defs>
          {activeTextureUrl && (
            <pattern id="studio3dTex" patternUnits="objectBoundingBox" width="1" height="1">
              <image href={activeTextureUrl} width="100%" height="100%" preserveAspectRatio="xMidYMid slice" />
            </pattern>
          )}
        </defs>

        {/* Grid floor */}
        {gridLines.map((gl, idx) => (
          <line
            key={idx}
            x1={gl.x1}
            y1={gl.y1}
            x2={gl.x2}
            y2={gl.y2}
            stroke={gl.major ? '#3d4550' : '#21262d'}
            strokeWidth={gl.major ? 1.4 : 1}
          />
        ))}

        {/* Projected 3D Panels */}
        {sortedPanels.map(({ region, pts3D, center2D }) => {
          const isSelected = studio3DSettings.selectedPanelIds.includes(region.id);
          const ptsStr = pts3D.map(p => `${p.sx.toFixed(1)},${p.sy.toFixed(1)}`).join(' ');
          let fill = 'none';
          if (studio3DSettings.shadingMode === 'solid') {
            fill = isSelected ? 'rgba(131, 222, 208, 0.25)' : 'rgba(54, 64, 76, 0.65)';
          } else if (studio3DSettings.shadingMode === 'material') {
            fill = activeTextureUrl ? 'url(#studio3dTex)' : studio3DSettings.baseColor;
          } else if (studio3DSettings.shadingMode === 'uv') {
            fill = 'rgba(179, 219, 131, 0.16)';
          }

          return (
            <g
              key={region.id}
              onClick={e => {
                e.stopPropagation();
                setStudio3DSettings({ selectedPanelIds: [region.id] });
              }}
              className="cursor-pointer"
            >
              <polygon
                points={ptsStr}
                fill={fill}
                fillOpacity={studio3DSettings.shadingMode === 'material' ? Math.min(1, shadeFactor) : 1}
                stroke={isSelected ? '#e9ba80' : '#83ded0'}
                strokeWidth={isSelected ? 2.4 : 1.4}
              />

              {/* Wireframe triangulation lines in wireframe or uv mode */}
              {(studio3DSettings.shadingMode === 'wireframe' || studio3DSettings.shadingMode === 'uv') &&
                pts3D.map((p, idx) => (
                  <line
                    key={idx}
                    x1={center2D.sx}
                    y1={center2D.sy}
                    x2={p.sx}
                    y2={p.sy}
                    stroke={studio3DSettings.shadingMode === 'uv' ? '#b3db83' : '#83ded0'}
                    strokeWidth={0.7}
                    strokeOpacity={0.5}
                  />
                ))}

              <text
                x={center2D.sx}
                y={center2D.sy}
                fill={isSelected ? '#e9ba80' : '#e7e9ed'}
                fontSize="11"
                fontFamily="monospace"
                textAnchor="middle"
              >
                {region.id}
              </text>

              {/* Transform Gizmo on selected panel */}
              {isSelected && studio3DSettings.showGizmos && (
                <g pointerEvents="none">
                  {studio3DSettings.transformMode === 'translate' && (
                    <>
                      <line x1={center2D.sx} y1={center2D.sy} x2={center2D.sx + 42} y2={center2D.sy} stroke="#e06c75" strokeWidth="2.2" />
                      <line x1={center2D.sx} y1={center2D.sy} x2={center2D.sx} y2={center2D.sy - 42} stroke="#98c379" strokeWidth="2.2" />
                      <line x1={center2D.sx} y1={center2D.sy} x2={center2D.sx - 24} y2={center2D.sy + 20} stroke="#61afef" strokeWidth="2.2" />
                      <circle cx={center2D.sx} cy={center2D.sy} r={4} fill="#e9ba80" />
                    </>
                  )}
                  {studio3DSettings.transformMode === 'rotate' && (
                    <>
                      <circle cx={center2D.sx} cy={center2D.sy} r={34} fill="none" stroke="#e06c75" strokeWidth="1.6" strokeDasharray="4 3" />
                      <ellipse cx={center2D.sx} cy={center2D.sy} rx={34} ry={14} fill="none" stroke="#61afef" strokeWidth="1.6" />
                    </>
                  )}
                  {studio3DSettings.transformMode === 'scale' && (
                    <>
                      <rect x={center2D.sx - 26} y={center2D.sy - 26} width={52} height={52} fill="none" stroke="#83ded0" strokeWidth="1.4" />
                      <rect x={center2D.sx + 23} y={center2D.sy - 29} width={6} height={6} fill="#e9ba80" />
                    </>
                  )}
                </g>
              )}
            </g>
          );
        })}

        {/* Axis orientation gizmo */}
        <g>
          <line x1={origin.sx} y1={origin.sy} x2={gX.x} y2={gX.y} stroke="#e06c75" strokeWidth="2" />
          <text x={gX.x + 5} y={gX.y + 3} fill="#e06c75" fontSize="10" fontFamily="monospace">
            X
          </text>
          <line x1={origin.sx} y1={origin.sy} x2={gY.x} y2={gY.y} stroke="#98c379" strokeWidth="2" />
          <text x={gY.x + 4} y={gY.y - 3} fill="#98c379" fontSize="10" fontFamily="monospace">
            Y
          </text>
          <line x1={origin.sx} y1={origin.sy} x2={gZ.x} y2={gZ.y} stroke="#61afef" strokeWidth="2" />
          <text x={gZ.x + 4} y={gZ.y + 3} fill="#61afef" fontSize="10" fontFamily="monospace">
            Z
          </text>
        </g>
      </svg>

      <div className="px-4 py-1.5 border-t border-[#343940] bg-[#16191d] text-[10px] font-mono text-[#a4adb8] flex items-center justify-between">
        <span>
          NATIVE SPATIAL PROJECTION · YAW {yaw}° · PITCH {pitch}° · EXPLODE {studio3DSettings.explode}%
        </span>
        <span>Drag viewport to orbit · Click panel to select · Three.js &amp; Blender Cloth Physics pending</span>
      </div>
    </div>
  );
}
