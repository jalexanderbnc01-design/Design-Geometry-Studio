import React, { useRef, useState } from 'react';
import { Bot, Cpu, FolderOpen, Save, Copy, Plus, Undo2, Redo2, Download } from 'lucide-react';
import { useProject } from '../store/ProjectContext';
import { useAiControl } from '../ai-control/AiControlContext';
import { WorkspaceId } from '../types/dgs';

const STEPS: { id: WorkspaceId; num: string; label: string }[] = [
  { id: 'import', num: '01', label: 'Template' },
  { id: 'geometry', num: '02', label: 'Geometry' },
  { id: 'vector', num: '03', label: 'Vector' },
  { id: 'pattern', num: '04', label: 'Pattern' },
  { id: 'artwork', num: '05', label: 'Artwork' },
  { id: 'ai-design', num: '06', label: 'AI Design' },
  { id: 'studio-3d', num: '07', label: '3D Studio' },
  { id: 'sewing', num: '08', label: 'Sewing' },
  { id: 'simulation', num: '09', label: 'Simulation' },
  { id: 'blender', num: '10', label: 'Blender' },
  { id: 'production', num: '11', label: 'Production' }
];

export function Header() {
  const {
    projectName,
    surface,
    regions,
    workspace,
    setWorkspace,
    history,
    future,
    undo,
    redo,
    createNewProject,
    saveToLocalLibrary,
    duplicateProject,
    exportProjectJson,
    importProjectJson,
    savedProjects,
    loadFromLocalLibrary,
    setEngineModalOpen
  } = useProject();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const { isPanelOpen, setIsPanelOpen } = useAiControl();

  const verifiedCount = regions.filter(r => r.verified).length;
  const isApproved = regions.length > 0 && verifiedCount === regions.length;

  const handleFileOpen = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') importProjectJson(reader.result);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <>
      <header className="h-[62px] sticky top-0 z-20 flex items-center gap-3 px-4 border-b border-[#343940] bg-[#181b1e]">
        <div className="flex items-center gap-2.5 font-bold tracking-[1.2px] shrink-0">
          <div className="h-[30px] w-[30px] rounded-[6px] bg-[#213b36] border border-[#83ded0] flex items-center justify-center text-[#83ded0] text-[18px]">
            ◇
          </div>
          <div>
            <div className="text-xs">
              XELIME <span className="text-[#83ded0]">/ DGS</span>
            </div>
            <div className="text-[9px] text-[#a4adb8] tracking-[1.4px] font-normal">DESIGN GEOMETRY STUDIO V4</div>
          </div>
        </div>

        <div className="hidden xl:block text-[#a4adb8] text-[11px] font-mono truncate max-w-[260px] border-l border-[#343940] pl-3">
          {projectName} / {surface.toUpperCase()}
        </div>

        <div className="flex-1" />

        <span
          className={`hidden sm:inline-block border px-2 py-1 rounded text-[10px] tracking-[0.5px] font-mono ${
            isApproved ? 'border-[#3c625b] text-[#b3db83] bg-[#172b28]' : 'border-[#4b4133] text-[#e9ba80] bg-[#29251f]'
          }`}
        >
          {isApproved ? 'GEOMETRY APPROVED' : `UNVERIFIED (${verifiedCount}/${regions.length})`}
        </span>

        <div className="flex items-center gap-1 relative">
          <button
            data-testid="btn-undo"
            aria-label="Undo last operation"
            onClick={undo}
            disabled={!history.length}
            title={history.length ? `Undo: ${history[history.length - 1].label}` : 'Nothing to undo'}
            className="p-1.5 bg-[#242930] border border-[#343940] rounded hover:border-[#83ded0] disabled:opacity-40"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            data-testid="btn-redo"
            aria-label="Redo undone operation"
            onClick={redo}
            disabled={!future.length}
            title={future.length ? `Redo: ${future[0].label}` : 'Nothing to redo'}
            className="p-1.5 bg-[#242930] border border-[#343940] rounded hover:border-[#83ded0] disabled:opacity-40"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>

          <div className="h-4 border-l border-[#343940] mx-1" />

          <button
            data-testid="btn-new-project"
            aria-label="New blank project"
            onClick={createNewProject}
            title="New blank project"
            className="px-2 py-1 text-[11px] bg-[#242930] border border-[#343940] rounded hover:border-[#83ded0] flex items-center gap-1"
          >
            <Plus className="w-3 h-3" /> New
          </button>
          <button
            data-testid="btn-save-project"
            aria-label="Save project snapshot"
            onClick={saveToLocalLibrary}
            title="Save project to IndexedDB"
            className="px-2 py-1 text-[11px] bg-[#242930] border border-[#343940] rounded hover:border-[#83ded0] flex items-center gap-1"
          >
            <Save className="w-3 h-3" /> Save
          </button>
          <button
            data-testid="btn-open-project"
            aria-label="Open saved project"
            onClick={() => setLibraryOpen(!libraryOpen)}
            title="Open saved project or JSON file"
            className="px-2 py-1 text-[11px] bg-[#242930] border border-[#343940] rounded hover:border-[#83ded0] flex items-center gap-1"
          >
            <FolderOpen className="w-3 h-3" /> Open
          </button>
          <button
            data-testid="btn-dup-project"
            aria-label="Duplicate project"
            onClick={duplicateProject}
            title="Duplicate project"
            className="hidden md:flex px-2 py-1 text-[11px] bg-[#242930] border border-[#343940] rounded hover:border-[#83ded0] items-center gap-1"
          >
            <Copy className="w-3 h-3" /> Dup
          </button>
          <button
            data-testid="btn-export-json"
            aria-label="Download project JSON"
            onClick={exportProjectJson}
            title="Download project JSON"
            className="px-2.5 py-1 text-[11px] bg-[#242930] border border-[#343940] rounded hover:border-[#83ded0] text-[#83ded0] flex items-center gap-1"
          >
            <Download className="w-3 h-3" /> JSON
          </button>
          <button
            data-testid="btn-engine-manager"
            aria-label="Open Engineering Engine Manager"
            onClick={() => setEngineModalOpen(true)}
            title="Open Engineering Engine Manager"
            className="px-2.5 py-1 text-[11px] bg-[#20312f] border border-[#47726c] rounded hover:border-[#83ded0] text-[#83ded0] flex items-center gap-1"
          >
            <Cpu className="w-3 h-3" /> Engines
          </button>
          <button
            data-testid="btn-toggle-ai-control"
            aria-label="Toggle AI Control Panel"
            onClick={() => setIsPanelOpen(!isPanelOpen)}
            title="Open or hide AI UI Control System"
            className={`px-2.5 py-1 text-[11px] rounded border flex items-center gap-1 transition-colors ${
              isPanelOpen
                ? 'bg-[#83ded0] text-[#10211e] border-[#83ded0] font-bold'
                : 'bg-[#20312f] border-[#47726c] hover:border-[#83ded0] text-[#83ded0]'
            }`}
          >
            <Bot className="w-3 h-3" /> AI Control
          </button>

          {libraryOpen && (
            <div className="absolute right-0 top-9 w-64 bg-[#1b1e23] border border-[#343940] rounded shadow-2xl p-2 z-30 text-xs">
              <button
                onClick={() => {
                  setLibraryOpen(false);
                  fileInputRef.current?.click();
                }}
                className="w-full text-left px-2.5 py-1.5 rounded bg-[#25292f] hover:border-[#83ded0] border border-[#343940] mb-2 text-[#83ded0]"
              >
                Import .json project file...
              </button>
              <div className="text-[10px] font-mono text-[#a4adb8] px-1 mb-1">LOCAL INDEXEDDB PROJECTS</div>
              {savedProjects.length === 0 ? (
                <div className="text-[11px] text-[#a4adb8] px-1 py-2">No saved snapshots yet. Click Save first.</div>
              ) : (
                <div className="max-h-44 overflow-y-auto space-y-1">
                  {savedProjects.map(p => (
                    <button
                      key={p.id}
                      onClick={() => {
                        loadFromLocalLibrary(p.id);
                        setLibraryOpen(false);
                      }}
                      className="w-full text-left px-2 py-1.5 rounded hover:bg-[#25292f] border border-transparent hover:border-[#343940]"
                    >
                      <div className="font-medium text-[#e7e9ed] truncate">{p.name}</div>
                      <div className="text-[10px] text-[#a4adb8]">
                        {p.surface} · {p.regionCount} regions
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <input ref={fileInputRef} type="file" accept=".json,application/json" onChange={handleFileOpen} hidden />
      </header>

      <nav className="steps sticky top-[62px] z-10 flex gap-1 p-1.5 bg-[#14171a] border-b border-[#343940] overflow-x-auto">
        {STEPS.map(step => {
          const isActive = workspace === step.id;
          return (
            <button
              key={step.id}
              data-testid={`nav-step-${step.id}`}
              aria-label={`Switch to ${step.num} ${step.label} Studio`}
              onClick={() => setWorkspace(step.id)}
              className={`step flex items-center gap-1.5 px-2.5 py-1.5 rounded text-[11px] whitespace-nowrap transition-colors border ${
                isActive
                  ? 'text-[#83ded0] bg-[#20312f] border-[#47726c] font-semibold'
                  : 'text-[#a4adb8] border-transparent hover:text-[#e7e9ed] hover:bg-[#1b1e23]'
              }`}
            >
              <span className="font-mono text-[9px] border border-[#343940] px-1 py-0.5 rounded">{step.num}</span>
              <span>{step.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
