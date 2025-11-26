"use client";

import { useState, useMemo } from 'react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { betaPdf, ForecastData } from '../utils/forecast-data';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface Props {
  data: ForecastData;
}

export default function FittingVisualization({ data }: Props) {
  const [showDistributions, setShowDistributions] = useState(false);

  const x = useMemo(() => Array.from({ length: 150 }, (_, i) => i / 149), []);

  // Use last 3 forecasters with distinct colors
  const forecasterColors = [
    { main: '#E74B19', name: 'Forecaster 1' }, // FRI Orange
    { main: '#81B8E9', name: 'Forecaster 2' }, // FRI Light Blue
    { main: '#102F46', name: 'Forecaster 3' }, // FRI Dark Blue
  ];

  // Get quantiles for the last 3 forecasters to display in explanation
  const startIdx = Math.max(0, data.uniqueFittedParams.length - 3);
  const numToShow = Math.min(3, data.uniqueFittedParams.length);
  const displayedForecasters = [];
  for (let i = startIdx; i < startIdx + numToShow; i++) {
    const idx = data.uniqueForecastIndices[i];
    const [p25, p50, p75] = data.forecasts[idx];
    displayedForecasters.push({
      name: forecasterColors[i - startIdx].name,
      color: forecasterColors[i - startIdx].main,
      p25,
      p50,
      p75,
    });
  }

  const chartData = useMemo(() => {
    const datasets: any[] = [];

    // Use only last 3 unique forecasters
    const numToShow = Math.min(3, data.uniqueFittedParams.length);
    const startIdx = Math.max(0, data.uniqueFittedParams.length - 3);

    for (let i = startIdx; i < startIdx + numToShow; i++) {
      const [a, b] = data.uniqueFittedParams[i];
      const idx = data.uniqueForecastIndices[i];
      const [p25, p50, p75] = data.forecasts[idx];
      const color = forecasterColors[i - startIdx];

      // Add fitted distribution (only if hovering)
      if (showDistributions) {
        const y = x.map(xi => betaPdf(xi, a, b));
        datasets.push({
          label: `${color.name} Distribution`,
          data: x.map((xi, idx) => ({ x: xi, y: y[idx] })),
          borderColor: color.main,
          backgroundColor: color.main,
          borderWidth: 2,
          pointRadius: 0,
          fill: false,
          tension: 0.4,
          showLine: true,
        });
      }

      // Add quantile scatter points (always visible)
      const quantilePoints = [
        { x: p25, y: betaPdf(p25, a, b), label: '25th' },
        { x: p50, y: betaPdf(p50, a, b), label: '50th' },
        { x: p75, y: betaPdf(p75, a, b), label: '75th' },
      ];

      datasets.push({
        label: showDistributions ? '' : `${color.name} Quantiles`,
        data: quantilePoints,
        borderColor: 'white',
        backgroundColor: color.main,
        pointRadius: 6,
        pointBorderWidth: 2,
        pointStyle: 'circle',
        showLine: false,
      });
    }

    return { datasets };
  }, [data, x, showDistributions, forecasterColors]);

  const options = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: true,
    aspectRatio: 4 / 3,
    animation: {
      duration: 600,
      easing: 'easeInOutQuart' as const,
      animateScale: true,
    },
    plugins: {
      legend: {
        display: true,
        position: 'top' as const,
        align: 'start' as const,
        labels: {
          usePointStyle: true,
          filter: (item: any) => item.text !== undefined && item.text !== '',
        },
      },
      title: {
        display: true,
        text: 'Fitting Distributions from Quantiles',
        font: {
          size: 14,
          weight: 'bold' as const,
        },
      },
      tooltip: {
        callbacks: {
          label: function(context: any) {
            if (context.dataset.showLine) {
              return `${context.dataset.label}`;
            }
            return `${context.dataset.label}: ${context.parsed.x.toFixed(3)}`;
          }
        }
      }
    },
    scales: {
      x: {
        type: 'linear' as const,
        title: {
          display: true,
          text: 'Forecast',
          font: {
            size: 12,
            weight: 'bold' as const,
          },
        },
        min: -0.05,
        max: 1.05,
      },
      y: {
        type: 'linear' as const,
        display: false,
        min: 0,
        max: 7,
      },
    },
  }), []);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Left column - Explanation */}
      <div className="flex flex-col justify-center space-y-4">
        <h2 className="text-lg font-bold text-gray-800">
          Fitting Distributions from Quantiles
        </h2>
        <p className="text-sm text-gray-700">
          When forecasters provide three quantiles (25th, 50th, and 75th percentiles),
          we can fit a continuous probability distribution to represent their full belief.
        </p>
        <p className="text-sm text-gray-700">
          We use the <strong>Beta distribution</strong>, which is flexible and naturally
          bounded between 0 and 1. The fitting process finds the distribution parameters
          that best match the provided quantiles.
        </p>

        {/* Quantiles table */}
        <div>
          <p className="text-sm font-semibold text-gray-800 mb-2">Example Quantiles:</p>
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-gray-300">
                <th className="text-left py-1 px-2 font-semibold text-gray-700">Forecaster</th>
                <th className="text-right py-1 px-2 font-semibold text-gray-700">25th</th>
                <th className="text-right py-1 px-2 font-semibold text-gray-700">50th</th>
                <th className="text-right py-1 px-2 font-semibold text-gray-700">75th</th>
              </tr>
            </thead>
            <tbody>
              {displayedForecasters.map((forecaster) => (
                <tr key={forecaster.name} className="border-b border-gray-200">
                  <td className="py-1 px-2">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full flex-shrink-0"
                        style={{ backgroundColor: forecaster.color }}
                      />
                      <span className="font-medium">{forecaster.name}</span>
                    </div>
                  </td>
                  <td className="text-right py-1 px-2 text-gray-700">{forecaster.p25.toFixed(3)}</td>
                  <td className="text-right py-1 px-2 text-gray-700">{forecaster.p50.toFixed(3)}</td>
                  <td className="text-right py-1 px-2 text-gray-700">{forecaster.p75.toFixed(3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="text-xs text-gray-500 italic mt-2">
          Hover over the chart to see the fitted distributions
        </p>
      </div>

      {/* Right column - Visualization */}
      <div
        onMouseEnter={() => setShowDistributions(true)}
        onMouseLeave={() => setShowDistributions(false)}
        className="relative"
      >
        <Line data={chartData} options={options} />
        {!showDistributions && (
          <div className="absolute bottom-2 right-2 text-xs text-gray-500 italic pointer-events-none">
            Hover to see fitted distributions
          </div>
        )}
      </div>
    </div>
  );
}
