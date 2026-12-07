import React from 'react';
import { useProject } from '../store/ProjectContext';

export function Footer() {
  const { footerState, regions, engines, setEngineModalOpen } = useProject();
  const verifiedCount = regions.filter(r => r.verified).length;
  const nativeCount = engines.filter(e => e.status === 'Native').length;
  const externalPendingCount = engines.length - nativeCount;

  return (
    <footer className="h-[34px] flex items-center justify-between px-4 bg-[#171a1d] border-t border-[#343940] text-[#a4adb8] text-[11px]">
      <div className="flex items-center gap-3">
        <span>
          ● LOCAL WORKSPACE &nbsp; / &nbsp; Verified: {verifiedCount}/{regions.length}
        </span>
        <button
          onClick={() => setEngineModalOpen(true)}
          className="hidden sm:inline font-mono text-[10px] text-[#83ded0] hover:underline"
        >
          Native: {nativeCount} · Bridges pending: {externalPendingCount}
        </button>
      </div>
      <span className="truncate max-w-[440px]">{footerState}</span>
      <span className="font-mono text-[10px]">XELIME DGS / V4</span>
    </footer>
  );
}
