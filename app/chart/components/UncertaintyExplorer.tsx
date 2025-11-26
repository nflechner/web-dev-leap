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

  // Get description for current visualization type
  const getViewDescription = () => {
    switch (selectedView) {
      case 'default':
        return 'Shows all forecasters\' distributions overlaid on the same chart, allowing you to see both individual predictions and overall agreement.';
      case 'between':
        return 'Highlights the spread between forecasters by showing the range of their median predictions, visualizing how much they disagree.';
      case 'within':
        return 'Displays the uncertainty ranges within each forecaster\'s predictions, showing how confident each forecaster is about their own forecast.';
      case 'quantiles':
        return 'Shows the median of all forecasters\' quantile predictions, providing a central tendency view of the forecast distributions.';
      case 'iqr':
        return 'Displays the median interquartile range (IQR) across all forecasters, showing the typical spread of the middle 50% of predictions.';
      default:
        return '';
    }
  };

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
    return generateForecastsWithControls(7, withinScale, betweenLevel, 12, false); // 13, 44, 41, 43, 51, 10 are kinda nice
  }, [withinScale, betweenLevel]);

  return (
    <div className="w-full max-w-5xl mx-auto px-8">
      {/* Fitting visualization - first chart */}
      <div className="bg-white border border-gray-200 rounded-lg p-6 mb-8">
        <FittingVisualization data={forecastData} />
      </div>

      {/* 2-column layout: Chart (left 2/3) + Controls (right 1/3) - now with equal column heights */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '2fr 1fr',
          gap: '1.5rem',
          marginBottom: '2rem',
          alignItems: 'stretch', // ensure items stretch to same height
        }}
      >
        {/* Left column: Chart (2/3 width), full height with flex */}
        <div style={{ minWidth: 0, display: "flex", flexDirection: "column", height: "100%" }}>
          <div className="bg-white border border-gray-200 rounded-lg p-6 h-full flex flex-col">
            <UnifiedChartView data={forecastData} viewMode={selectedView} />
          </div>
        </div>

        {/* Right column: Controls (1/3 width), full height with flex */}
        <div style={{ minWidth: 0, display: "flex", flexDirection: "column", height: "100%" }}>
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-6 h-full flex flex-col">
            <h2 className="text-lg font-bold mb-3 text-gray-800">
              Uncertainty Controls
            </h2>

            <p className="text-sm text-gray-600 mb-6 leading-relaxed">
              This visualization shows multiple forecasters' predictions over time. Each forecaster has their own distribution (within-forecaster uncertainty) and they disagree with each other (between-forecaster disagreement).
            </p>

            <div className="space-y-6">
              <UncertaintySlider
                label="Within-Forecaster Uncertainty"
                description="Controls how confident each individual forecaster is about their prediction. Lower values = more confident (narrower distributions)."
                value={withinScale}
                min={0.5}
                max={1.5}
                step={0.01}
                onChange={handleWithinChange}
                formatValue={(v) => `${v.toFixed(2)}×`}
              />

              <UncertaintySlider
                label="Between-Forecaster Disagreement"
                description="Controls how much forecasters disagree with each other. Higher values = more disagreement (distributions spread further apart)."
                value={betweenLevel}
                min={0.0}
                max={2.0}
                step={0.01}
                onChange={handleBetweenChange}
                formatValue={(v) => v.toFixed(2)}
              />
            </div>

            {/* Dropdown below sliders */}
            <div className="mt-6">
              <label className="text-sm font-semibold text-gray-800 mb-2 block">
               Uncertainty Type
              </label>
              <select
                value={selectedView}
                onChange={(e) => setSelectedView(e.target.value as any)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-800 font-medium hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
              >
                <option value="default">Default View</option>
                <option value="between">Between-Forecaster Disagreement</option>
                <option value="within">Within-Forecaster Uncertainty</option>
                <option value="quantiles">Median Quantiles</option>
                <option value="iqr">Median IQR</option>
              </select>

              {/* whitespace for separation */}
              <div style={{ height: "1rem" }} />

              {/* Visualization type description */}
              <h3 className="text-sm font-semibold text-gray-800 mb-2">
                Uncertainty Type Description
              </h3>
              <p className="text-xs text-gray-600 mt-3 leading-relaxed">
                {getViewDescription()}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
