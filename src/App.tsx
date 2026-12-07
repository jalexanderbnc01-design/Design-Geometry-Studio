import React, { useEffect, useState } from 'react';
import { ProjectProvider, useProject } from './store/ProjectContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { LeftSidebar } from './components/LeftSidebar';
import { RightSidebar } from './components/RightSidebar';
import { WorkspaceViews } from './workspaces/WorkspaceViews';
import { EngineManagerModal } from './components/EngineManagerModal';
import { AiControlProvider } from './ai-control/AiControlContext';
import { AiControlPanel } from './ai-control/components/AiControlPanel';

function AppContent() {
  const {
    toastMessage,
    isCanvasExpanded,
    undo,
    redo,
    setGeometrySettings,
    showGrid,
    setShowGrid
  } = useProject();

  const [leftWidth, setLeftWidth] = useState(248);
  const [rightWidth, setRightWidth] = useState(344);

  // Global keyboard shortcuts matching CAD conventions
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      } else if (e.key.toLowerCase() === 'v') {
        setGeometrySettings({ activeTool: 'select' });
      } else if (e.key.toLowerCase() === 'a') {
        setGeometrySettings({ activeTool: 'direct-select' });
      } else if (e.key.toLowerCase() === 'p') {
        setGeometrySettings({ activeTool: 'pen' });
      } else if (e.key.toLowerCase() === 'm') {
        setGeometrySettings({ activeTool: 'measure' });
      } else if (e.key.toLowerCase() === 'g') {
        setShowGrid(!showGrid);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo, setGeometrySettings, showGrid, setShowGrid]);

  const startResize = (side: 'left' | 'right', e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const initW = side === 'left' ? leftWidth : rightWidth;
    const onMove = (ev: MouseEvent) => {
      const delta = ev.clientX - startX;
      if (side === 'left') setLeftWidth(Math.max(200, Math.min(360, initW + delta)));
      else setRightWidth(Math.max(280, Math.min(480, initW - delta)));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  return (
    <div className="min-h-screen bg-[#141619] text-[#e7e9ed] flex flex-col font-sans selection:bg-[#83ded0] selection:text-[#10211e]">
      <Header />
      <div
        className="flex-1 grid grid-cols-1 lg:grid-cols-[var(--lw)_minmax(300px,1fr)_var(--rw)] min-h-[calc(100vh-146px)]"
        style={
          {
            '--lw': isCanvasExpanded ? '0px' : `${leftWidth}px`,
            '--rw': isCanvasExpanded ? '0px' : `${rightWidth}px`
          } as React.CSSProperties
        }
      >
        {!isCanvasExpanded && (
          <div className="relative flex flex-col min-w-0">
            <LeftSidebar />
            <div
              onMouseDown={e => startResize('left', e)}
              title="Drag to resize Explorer"
              className="hidden lg:block absolute top-0 bottom-0 right-0 w-1.5 cursor-col-resize hover:bg-[#83ded0]/40 z-20"
            />
          </div>
        )}

        <WorkspaceViews />

        {!isCanvasExpanded && (
          <div className="relative flex flex-col min-w-0">
            <div
              onMouseDown={e => startResize('right', e)}
              title="Drag to resize Inspector"
              className="hidden lg:block absolute top-0 bottom-0 left-0 w-1.5 cursor-col-resize hover:bg-[#83ded0]/40 z-20"
            />
            <RightSidebar />
          </div>
        )}
      </div>
      <Footer />
      <EngineManagerModal />
      <AiControlPanel />
      {toastMessage && (
        <div className="fixed bottom-12 left-1/2 -translate-x-1/2 bg-[#263c37] border border-[#4b8578] px-4 py-2.5 rounded shadow-2xl z-50 text-xs text-[#83ded0] font-mono">
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ProjectProvider>
      <AiControlProvider>
        <AppContent />
      </AiControlProvider>
    </ProjectProvider>
  );
}
