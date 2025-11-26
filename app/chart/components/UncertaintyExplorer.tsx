"use client";

import { useState, useMemo } from 'react';
import { generateForecastsWithControls } from '../utils/forecast-data';
import UncertaintySlider from './UncertaintySlider';
import BetweenForecasterDisagreement from './BetweenForecasterDisagreement';
import WithinForecasterUncertainty from './WithinForecasterUncertainty';
import MedianQuantiles from './MedianQuantiles';
import MedianIQR from './MedianIQR';

export default function UncertaintyExplorer() {
  // State for slider controls
  const [withinScale, setWithinScale] = useState(1.0);
  const [betweenLevel, setBetweenLevel] = useState(1.0);

  // Memoized data generation - only recalculates when sliders change
  const forecastData = useMemo(() => {
    console.log('Regenerating forecast data with:', { withinScale, betweenLevel });
    return generateForecastsWithControls(10, withinScale, betweenLevel, 46, false);
  }, [withinScale, betweenLevel]);

  return (
    <div className="w-full">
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
          max={2.0}
          step={0.1}
          defaultValue={1.0}
          onChange={setWithinScale}
          formatValue={(v) => `${v.toFixed(1)}×`}
        />

        <UncertaintySlider
          label="Between-Forecaster Disagreement"
          description="Controls how much forecasters agree (convergence ← → full spread)"
          value={betweenLevel}
          min={0.0}
          max={1.0}
          step={0.05}
          defaultValue={1.0}
          onChange={setBetweenLevel}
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
