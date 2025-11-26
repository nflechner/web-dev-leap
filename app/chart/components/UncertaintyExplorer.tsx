"use client";

import { useState, useMemo, useCallback, useRef } from 'react';
import { generateForecastsWithControls } from '../utils/forecast-data';
import UncertaintySlider from './UncertaintySlider';
import FittingVisualization from './FittingVisualization';
import BetweenForecasterDisagreement from './BetweenForecasterDisagreement';
import WithinForecasterUncertainty from './WithinForecasterUncertainty';
import MedianQuantiles from './MedianQuantiles';
import MedianIQR from './MedianIQR';

export default function UncertaintyExplorer() {
  // State for slider controls
  const [withinScale, setWithinScale] = useState(1.0);
  const [betweenLevel, setBetweenLevel] = useState(1.0);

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
    <div className="w-full">
      {/* Fitting visualization - first chart with explanation */}
      <div className="bg-white border border-gray-200 rounded-lg p-6 mb-8">
        <FittingVisualization data={forecastData} />
      </div>

      {/* Slider controls panel */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-6 mb-8">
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

      {/* 2x2 grid of charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <BetweenForecasterDisagreement data={forecastData} />
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <WithinForecasterUncertainty data={forecastData} />
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <MedianQuantiles data={forecastData} />
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <MedianIQR data={forecastData} />
        </div>
      </div>
    </div>
  );
}
