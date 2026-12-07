import React from 'react';
import { getControlSpec } from '../contracts/controls';

interface SliderControlProps {
  specId?: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number) => void;
  disabled?: boolean;
}

export function SliderControl({
  specId,
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  onChange,
  disabled
}: SliderControlProps) {
  const spec = specId ? getControlSpec(specId) : undefined;
  const isExternalDisabled = spec?.implementationStatus === 'external-required';
  const finalDisabled = disabled || isExternalDisabled;

  return (
    <div
      className="space-y-1"
      title={spec ? `${spec.id} · ${spec.engineOperation}${spec.requirementNote ? ' — ' + spec.requirementNote : ''}` : undefined}
    >
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-[#a4adb8] truncate">{label}</span>
        <span className="font-mono text-[#e7e9ed] tabular-nums">
          {Number.isInteger(step) ? value : value.toFixed(step < 0.01 ? 3 : 2)}
          {unit}
        </span>
      </div>
      <input
        type="range"
        data-testid={specId ? `ctrl-${specId}` : undefined}
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={finalDisabled}
        onChange={e => onChange(Number(e.target.value))}
        className="w-full h-1.5 bg-[#121518] rounded-lg appearance-none cursor-pointer accent-[#83ded0] disabled:opacity-40 disabled:cursor-not-allowed"
      />
    </div>
  );
}

interface ToggleControlProps {
  specId?: string;
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}

export function ToggleControl({ specId, label, checked, onChange, disabled }: ToggleControlProps) {
  const spec = specId ? getControlSpec(specId) : undefined;
  const finalDisabled = disabled || spec?.implementationStatus === 'external-required';

  return (
    <label
      className={`flex items-center justify-between gap-2 py-1 text-[11px] ${
        finalDisabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
      }`}
      title={spec ? `${spec.id} · ${spec.engineOperation}` : undefined}
    >
      <span className="text-[#a4adb8]">{label}</span>
      <input
        type="checkbox"
        data-testid={specId ? `ctrl-${specId}` : undefined}
        aria-label={label}
        checked={checked}
        disabled={finalDisabled}
        onChange={e => onChange(e.target.checked)}
        className="accent-[#83ded0]"
      />
    </label>
  );
}

interface SelectControlProps {
  specId?: string;
  label: string;
  value: string;
  options: { label: string; value: string }[];
  onChange: (v: string) => void;
  disabled?: boolean;
}

export function SelectControl({ specId, label, value, options, onChange, disabled }: SelectControlProps) {
  const spec = specId ? getControlSpec(specId) : undefined;
  return (
    <div title={spec ? `${spec.id} · ${spec.engineOperation}` : undefined}>
      <label className="block text-[11px] text-[#a4adb8] mb-1">{label}</label>
      <select
        data-testid={specId ? `ctrl-${specId}` : undefined}
        aria-label={label}
        value={value}
        disabled={disabled}
        onChange={e => onChange(e.target.value)}
        className="w-full bg-[#121518] border border-[#343940] rounded px-2.5 py-1.5 text-xs text-[#e7e9ed] outline-none focus:border-[#83ded0]"
      >
        {options.map(o => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

interface ExternalEngineButtonProps {
  specId: string;
  label: string;
  className?: string;
}

export function ExternalEngineButton({ specId, label, className = '' }: ExternalEngineButtonProps) {
  const spec = getControlSpec(specId);
  return (
    <div className="space-y-1">
      <button
        type="button"
        data-testid={`ctrl-${specId}`}
        aria-label={label}
        disabled
        title={spec?.requirementNote || 'Requires external engine integration'}
        className={`w-full py-2 px-3 bg-[#171a1f] border border-[#4b4133] text-[#a4adb8] rounded text-xs cursor-not-allowed opacity-70 flex items-center justify-between ${className}`}
      >
        <span>{label}</span>
        <span className="font-mono text-[9px] text-[#e9ba80] border border-[#62533d] px-1.5 py-0.5 rounded">
          ENGINE REQUIRED
        </span>
      </button>
      {spec?.requirementNote && (
        <div className="text-[10px] text-[#a4adb8] leading-snug px-0.5">{spec.requirementNote}</div>
      )}
    </div>
  );
}
