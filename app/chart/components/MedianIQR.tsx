"use client";

import { useMemo } from 'react';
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
import { color50th } from '../utils/colors';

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

export default function MedianIQR({ data }: Props) {
  const x = useMemo(() => Array.from({ length: 500 }, (_, i) => i / 499), []);

  const chartData = useMemo(() => {
    const datasets = [];
    const medianScatterPoints: { x: number; y: number }[] = [];

    // Plot all unique fitted distributions (spaghetti plot)
    for (let i = 0; i < data.uniqueFittedParams.length; i++) {
      const [a, b] = data.uniqueFittedParams[i];
      const y = x.map(xi => betaPdf(xi, a, b));

      datasets.push({
        data: x.map((xi, idx) => ({ x: xi, y: y[idx] })),
        borderColor: 'rgba(128, 128, 128, 0.6)',
        backgroundColor: 'rgba(128, 128, 128, 0.6)',
        borderWidth: 0.8,
        pointRadius: 0,
        fill: false,
        tension: 0.4,
        showLine: true,
      });

      // Mark the median (50th percentile) of each unique forecaster line
      const trueI = data.uniqueForecastIndices[i];
      const medianVal = data.forecasts[trueI][1];
      const yVal = betaPdf(medianVal, a, b);
      medianScatterPoints.push({ x: medianVal, y: yVal });
    }

    // Add all median scatter points as one dataset
    datasets.push({
      data: medianScatterPoints,
      borderColor: color50th,
      backgroundColor: color50th,
      pointRadius: 2,
      showLine: false,
    });

    // Calculate aggregate statistics for medians
    const medians = data.forecasts.map(f => f[1]);
    const medianOfMedians = calculatePercentile(medians, 50);
    const p25OfMedians = calculatePercentile(medians, 25);
    const p75OfMedians = calculatePercentile(medians, 75);

    const typicalHeight = 0.1;

    // Plot aggregate markers
    datasets.push({
      label: `25th percentile of medians (${p25OfMedians.toFixed(3)})`,
      data: [{ x: p25OfMedians, y: typicalHeight }],
      borderColor: color50th,
      backgroundColor: color50th,
      pointRadius: 5,
      pointStyle: 'circle',
      showLine: false,
    });

    datasets.push({
      label: `Median of medians (${medianOfMedians.toFixed(3)})`,
      data: [{ x: medianOfMedians, y: typicalHeight }],
      borderColor: color50th,
      backgroundColor: color50th,
      pointRadius: 6,
      pointStyle: 'circle',
      showLine: false,
    });

    datasets.push({
      label: `75th percentile of medians (${p75OfMedians.toFixed(3)})`,
      data: [{ x: p75OfMedians, y: typicalHeight }],
      borderColor: color50th,
      backgroundColor: color50th,
      pointRadius: 5,
      pointStyle: 'circle',
      showLine: false,
    });

    return { datasets };
  }, [data, x]);

  const options = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: true,
    aspectRatio: 4 / 3,
    animation: false, // Disable animations for smooth real-time morphing
    plugins: {
      legend: {
        display: true,
        position: 'top' as const,
        align: 'start' as const,
        labels: {
          filter: (item: any) => item.text !== undefined && item.text !== 'undefined',
        },
      },
      title: {
        display: true,
        text: '25th, 50th and 75th Percentiles (IQR) of Median Forecasts',
        font: {
          size: 14,
          weight: 'bold' as const,
        },
      },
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
        max: 7, // Fixed scale for consistent visual comparison
      },
    },
  }), []);

  return <Line data={chartData} options={options} />;
}

function calculatePercentile(values: number[], percentile: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  const index = (percentile / 100) * (sorted.length - 1);
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  const weight = index - lower;
  return sorted[lower] * (1 - weight) + sorted[upper] * weight;
}
