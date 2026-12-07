import React from 'react';
import { useProject } from '../store/ProjectContext';
import { WorkspaceId } from '../types/dgs';
import { TemplateInspector } from '../workspaces/TemplateInspector';
import { GeometryInspector } from '../workspaces/GeometryInspector';
import { VectorInspector } from '../workspaces/VectorInspector';
import { PatternInspector } from '../workspaces/PatternInspector';
import { ArtworkInspector } from '../workspaces/ArtworkInspector';
import { AiDesignInspector } from '../workspaces/AiDesignInspector';
import { Studio3DInspector } from '../workspaces/Studio3DInspector';
import { SewingInspector } from '../workspaces/SewingInspector';
import { SimulationInspector } from '../workspaces/SimulationInspector';
import { BlenderInspector } from '../workspaces/BlenderInspector';
import { ProductionInspector } from '../workspaces/ProductionInspector';

const INSPECTOR_LABELS: Record<WorkspaceId, string> = {
  import: 'Image Processing',
  geometry: 'Vector & Geometry',
  vector: 'Tracing Engine',
  pattern: 'Pattern & Grading',
  artwork: 'Artwork Layers',
  'ai-design': 'AI & ControlNet',
  'studio-3d': '3D Stage & UV',
  sewing: 'Seam & Stitch',
  simulation: 'Cloth Physics',
  blender: 'Blender Bridge',
  production: 'Print & Export'
};

export function RightSidebar() {
  const { workspace, setWorkspace } = useProject();

  const quickTabs: WorkspaceId[] = [workspace];
  (['geometry', 'artwork', 'ai-design', 'production'] as WorkspaceId[]).forEach(t => {
    if (!quickTabs.includes(t)) quickTabs.push(t);
  });

  return (
    <aside className="bg-[#1b1e23] border-l border-[#343940] overflow-y-auto max-h-[calc(100vh-146px)] text-xs">
      <div className="sticky top-0 z-10 bg-[#1b1e23] border-b border-[#343940] flex items-center justify-between px-3 py-2 gap-2">
        <div className="flex overflow-x-auto gap-1">
          {quickTabs.map(tab => (
            <button
              key={tab}
              onClick={() => setWorkspace(tab)}
              className={`px-2 py-1 rounded text-[11px] whitespace-nowrap transition-colors ${
                workspace === tab ? 'bg-[#283630] text-[#83ded0] font-semibold' : 'text-[#a4adb8] hover:text-[#e7e9ed]'
              }`}
            >
              {INSPECTOR_LABELS[tab]}
            </button>
          ))}
        </div>
      </div>

      {workspace === 'import' && <TemplateInspector />}
      {workspace === 'geometry' && <GeometryInspector />}
      {workspace === 'vector' && <VectorInspector />}
      {workspace === 'pattern' && <PatternInspector />}
      {workspace === 'artwork' && <ArtworkInspector />}
      {workspace === 'ai-design' && <AiDesignInspector />}
      {workspace === 'studio-3d' && <Studio3DInspector />}
      {workspace === 'sewing' && <SewingInspector />}
      {workspace === 'simulation' && <SimulationInspector />}
      {workspace === 'blender' && <BlenderInspector />}
      {workspace === 'production' && <ProductionInspector />}
    </aside>
  );
}
