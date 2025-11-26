"use client";

import { friBrandColors } from '../utils/colors';

interface UncertaintySliderProps {
  label: string;
  description: string;
  value: number;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  onChange: (value: number) => void;
  formatValue?: (value: number) => string;
}

export default function UncertaintySlider({
  label,
  description,
  value,
  min,
  max,
  step,
  defaultValue,
  onChange,
  formatValue = (v) => v.toFixed(2),
}: UncertaintySliderProps) {
  const percentage = ((value - min) / (max - min)) * 100;

  const handleReset = () => {
    onChange(defaultValue);
  };

  return (
    <div className="mb-6">
      <div className="flex items-center justify-between mb-2">
        <div>
          <label className="text-sm font-semibold text-gray-800">
            {label}
          </label>
          <p className="text-xs text-gray-600 mt-0.5">{description}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm font-mono font-bold text-gray-900">
            {formatValue(value)}
          </span>
          <button
            onClick={handleReset}
            className="text-xs px-2 py-1 rounded border border-gray-300 hover:bg-gray-100 transition-colors"
            aria-label={`Reset ${label} to default`}
          >
            Reset
          </button>
        </div>
      </div>

      <div className="relative">
        {/* Background track */}
        <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
          {/* Progress fill */}
          <div
            className="h-full transition-all duration-150 ease-out"
            style={{
              width: `${percentage}%`,
              backgroundColor: friBrandColors.secondary.light, // #81B8E9
            }}
          />
        </div>

        {/* Slider input */}
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="absolute top-0 left-0 w-full h-2 opacity-0 cursor-pointer"
          aria-label={label}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={value}
        />

        {/* Custom thumb - positioned absolutely */}
        <div
          className="absolute top-1/2 -translate-y-1/2 pointer-events-none transition-all duration-150 ease-out"
          style={{
            left: `calc(${percentage}% - 10px)`,
          }}
        >
          <div
            className="w-5 h-5 rounded-full border-2 border-white shadow-lg"
            style={{
              backgroundColor: friBrandColors.primary.base, // #E74B19
            }}
          />
        </div>
      </div>

      {/* Min/Max labels */}
      <div className="flex justify-between mt-1">
        <span className="text-xs text-gray-500">{formatValue(min)}</span>
        <span className="text-xs text-gray-500">{formatValue(max)}</span>
      </div>
    </div>
  );
}
