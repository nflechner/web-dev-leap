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
import { color25th, color50th, color75th } from '../utils/colors';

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

export default function MedianQuantiles({ data }: Props) {
  const x = useMemo(() => Array.from({ length: 150 }, (_, i) => i / 149), []);

  const chartData = useMemo(() => {
    const datasets = [];

    const colors = {
      25: color25th,
      50: color50th,
      75: color75th,
    };

    // Collect all scatter points by percentile
    const scatterPoints = {
      25: [] as { x: number; y: number }[],
      50: [] as { x: number; y: number }[],
      75: [] as { x: number; y: number }[],
    };

    // Plot all unique fitted distributions (spaghetti plot)
    for (let i = 0; i < data.uniqueFittedParams.length; i++) {
      const [a, b] = data.uniqueFittedParams[i];
      const y = x.map(xi => betaPdf(xi, a, b));

      datasets.push({
        data: x.map((xi, idx) => ({ x: xi, y: y[idx] })),
        borderColor: 'rgba(128, 128, 128, 0.8)',
        backgroundColor: 'rgba(128, 128, 128, 0.8)',
        borderWidth: 0.8,
        pointRadius: 0,
        fill: false,
        tension: 0.4,
        showLine: true,
      });

      // Collect all three percentiles for each unique forecaster
      const idx = data.uniqueForecastIndices[i];
      for (let j = 0; j < 3; j++) {
        const percentile = [25, 50, 75][j] as 25 | 50 | 75;
        const val = data.forecasts[idx][j];
        const yVal = betaPdf(val, a, b);
        scatterPoints[percentile].push({ x: val, y: yVal });
      }
    }

    // Add scatter datasets for each percentile
    for (const [percentile, points] of Object.entries(scatterPoints)) {
      datasets.push({
        data: points,
        borderColor: colors[percentile as unknown as keyof typeof colors],
        backgroundColor: colors[percentile as unknown as keyof typeof colors],
        pointRadius: 2,
        showLine: false,
      });
    }

    // Calculate aggregate statistics
    const medianOfP25 = calculateMedian(data.forecasts.map(f => f[0]));
    const medianOfP50 = calculateMedian(data.forecasts.map(f => f[1]));
    const medianOfP75 = calculateMedian(data.forecasts.map(f => f[2]));

    const typicalHeight = 0.1;

    // Plot aggregate markers (larger sizes)
    datasets.push({
      label: `Median of 25th percentiles (${medianOfP25.toFixed(3)})`,
      data: [{ x: medianOfP25, y: typicalHeight }],
      borderColor: color25th,
      backgroundColor: color25th,
      pointRadius: 6,
      showLine: false,
    });

    datasets.push({
      label: `Median of 50th percentiles (${medianOfP50.toFixed(3)})`,
      data: [{ x: medianOfP50, y: typicalHeight }],
      borderColor: color50th,
      backgroundColor: color50th,
      pointRadius: 6,
      showLine: false,
    });

    datasets.push({
      label: `Median of 75th percentiles (${medianOfP75.toFixed(3)})`,
      data: [{ x: medianOfP75, y: typicalHeight }],
      borderColor: color75th,
      backgroundColor: color75th,
      pointRadius: 6,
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
        text: "Median of forecasters' 25th, 50th, and 75th Percentiles",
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

function calculateMedian(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}
