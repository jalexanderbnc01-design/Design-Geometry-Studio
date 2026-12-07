import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useAiControl } from '../AiControlContext';
import { searchControls } from '../registry/ControlRegistry';
import { WorkspaceId } from '../../types/dgs';

export function ControlRegistryExplorer() {
  const { bridge } = useAiControl();
  const [query, setQuery] = useState('');
  const [wsFilter, setWsFilter] = useState<WorkspaceId | 'global' | 'all'>('all');

  const items = useMemo(() => searchControls(query, bridge, wsFilter), [query, bridge, wsFilter]);

  return (
    <div className="p-2.5 space-y-2 text-[11px]">
      <div className="flex gap-1.5">
        <div className="flex-1 relative">
          <Search className="w-3.5 h-3.5 text-[#a4adb8] absolute left-2 top-2" />
          <input
            data-testid="ai-registry-search"
            aria-label="Search registered UI controls"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search ID, testId, engine, command..."
            className="w-full pl-7 pr-2 py-1 bg-[#121518] border border-[#343940] rounded text-[11px] text-[#e7e9ed] outline-none focus:border-[#83ded0]"
          />
        </div>
        <select
          aria-label="Filter controls by workspace"
          value={wsFilter}
          onChange={e => setWsFilter(e.target.value as WorkspaceId | 'global' | 'all')}
          className="bg-[#121518] border border-[#343940] rounded px-1.5 py-1 text-[10px] text-[#e7e9ed]"
        >
          <option value="all">All ({items.length})</option>
          <option value="global">Global</option>
          <option value="import">01 Template</option>
          <option value="geometry">02 Geometry</option>
          <option value="vector">03 Vector</option>
          <option value="pattern">04 Pattern</option>
          <option value="artwork">05 Artwork</option>
          <option value="ai-design">06 AI Design</option>
          <option value="studio-3d">07 3D Studio</option>
          <option value="sewing">08 Sewing</option>
          <option value="simulation">09 Simulation</option>
          <option value="blender">10 Blender</option>
          <option value="production">11 Production</option>
        </select>
      </div>

      <div className="space-y-1 max-h-[340px] overflow-y-auto pr-1">
        {items.map(ctrl => (
          <div key={ctrl.controlId} className="p-2 bg-[#14171b] border border-[#343940] rounded space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] text-[#83ded0] truncate">{ctrl.controlId}</span>
              <span
                className={`font-mono text-[9px] px-1 rounded border ${
                  ctrl.enabled
                    ? 'border-[#3c625b] text-[#b3db83] bg-[#172b28]'
                    : 'border-[#4b4133] text-[#e9ba80] bg-[#29251f]'
                }`}
              >
                {ctrl.enabled ? 'ENABLED' : 'EXTERNAL/DISABLED'}
              </span>
            </div>
            <div className="text-[#e7e9ed] font-medium">{ctrl.accessibleName}</div>
            <div className="text-[10px] text-[#a4adb8]">{ctrl.description}</div>
            <div className="flex flex-wrap gap-x-3 gap-y-0.5 font-mono text-[9px] text-[#a4adb8] pt-0.5 border-t border-[#242930]">
              <span>testId: {ctrl.testId}</span>
              <span>ws: {ctrl.workspace}</span>
              <span>type: {ctrl.controlType}</span>
              {ctrl.validRange && <span>range: {ctrl.validRange}</span>}
              {ctrl.currentValue !== undefined && (
                <span className="text-[#83ded0]">val: {JSON.stringify(ctrl.currentValue)}</span>
              )}
              {ctrl.associatedCommand && <span className="text-[#b3db83]">cmd: {ctrl.associatedCommand}</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
