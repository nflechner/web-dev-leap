"use client";

import { useState, useMemo, useCallback, useRef } from 'react';
import { generateForecastsWithControls } from '../utils/forecast-data';
import UncertaintySlider from './UncertaintySlider';
import FittingVisualization from './FittingVisualization';
import UnifiedChartView from './UnifiedChartView';

export default function UncertaintyExplorer() {
  // State for slider controls
  const [withinScale, setWithinScale] = useState(1.0);
  const [betweenLevel, setBetweenLevel] = useState(1.0);

  // State for dropdown selector
  const [selectedView, setSelectedView] = useState<'default' | 'between' | 'within' | 'quantiles' | 'iqr'>('default');

  // Throttle updates using requestAnimationFrame
  const rafIdWithin = useRef<number | null>(null);
  const rafIdBetween = useRef<number | null>(null);

  const handleWithinChange = useCallback((value: number) => {
    if (rafIdWithin.current !== null) {
      cancelAnimationFrame(rafIdWithin.current);
    }
    rafIdWithin.current = requestAnimationFrame(() => {
      setWithinScale(value);
      rafIdWithin.current = null;
    });
  }, []);

  const handleBetweenChange = useCallback((value: number) => {
    if (rafIdBetween.current !== null) {
      cancelAnimationFrame(rafIdBetween.current);
    }
    rafIdBetween.current = requestAnimationFrame(() => {
      setBetweenLevel(value);
      rafIdBetween.current = null;
    });
  }, []);

  // Memoized data generation - only recalculates when sliders change
  // Reduced to 7 forecasters for smoother real-time updates
  const forecastData = useMemo(() => {
    return generateForecastsWithControls(7, withinScale, betweenLevel, 10, false); // 41, 43, 51, 10 are kinda nice
  }, [withinScale, betweenLevel]);

  return (
    <div className="w-full max-w-5xl mx-auto px-8">
      {/* Fitting visualization - first chart */}
      <div className="bg-white border border-gray-200 rounded-lg p-6 mb-8">
        <FittingVisualization data={forecastData} />
      </div>

      {/* Slider controls + Dropdown panel (horizontal layout) */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-6 mb-8">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Left side: Sliders */}
          <div className="flex-1">
            <h2 className="text-lg font-bold mb-4 text-gray-800">
              Uncertainty Controls
            </h2>

            <UncertaintySlider
              label="Within-Forecaster Uncertainty"
              description="Adjusts the width of all distributions (narrower ← → wider)"
              value={withinScale}
              min={0.5}
              max={1.5}
              step={0.01}
              defaultValue={1.0}
              onChange={handleWithinChange}
              formatValue={(v) => `${v.toFixed(2)}×`}
            />

            <UncertaintySlider
              label="Between-Forecaster Disagreement"
              description="Controls how much forecasters agree (convergence ← → amplified spread)"
              value={betweenLevel}
              min={0.0}
              max={2.0}
              step={0.01}
              defaultValue={1.0}
              onChange={handleBetweenChange}
              formatValue={(v) => v.toFixed(2)}
            />
          </div>

          {/* Right side: Dropdown */}
          <div className="lg:w-64 flex flex-col justify-center">
            <label className="text-sm font-semibold text-gray-800 mb-2">
              Visualization Type
            </label>
            <select
              value={selectedView}
              onChange={(e) => setSelectedView(e.target.value as any)}
              className="px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-800 font-medium hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
            >
              <option value="default">Default View</option>
              <option value="between">Between-Forecaster Disagreement</option>
              <option value="within">Within-Forecaster Uncertainty</option>
              <option value="quantiles">Median Quantiles</option>
              <option value="iqr">Median IQR</option>
            </select>
          </div>
        </div>
      </div>

      {/* Single unified chart */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <UnifiedChartView data={forecastData} viewMode={selectedView} />
      </div>
    </div>
  );
}
