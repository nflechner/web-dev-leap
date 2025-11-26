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
import annotationPlugin from 'chartjs-plugin-annotation';
import { betaPdf, ForecastData } from '../utils/forecast-data';
import { color75th, color50th } from '../utils/colors';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  annotationPlugin
);

interface Props {
  data: ForecastData;
}

export default function BetweenForecasterDisagreement({ data }: Props) {
  const x = useMemo(() => Array.from({ length: 150 }, (_, i) => i / 149), []);

  const { chartData, annotations } = useMemo(() => {
    const datasets = [];

  // Calculate pooled distribution - average of all individual fitted distributions
  const allYs: number[][] = [];
  for (let i = 0; i < data.uniqueFittedParams.length; i++) {
    const [a, b] = data.uniqueFittedParams[i];

    // Validate parameters
    if (!isFinite(a) || !isFinite(b) || a <= 0 || b <= 0) {
      continue; // Skip this distribution
    }

    const y = x.map(xi => {
      const pdf = betaPdf(xi, a, b);
      if (!isFinite(pdf)) {
        return 0; // Replace NaN/Infinity with 0
      }
      return pdf;
    });

    allYs.push(y);
  }

  if (allYs.length === 0) {
  }

  const pooledPdf = x.map((_, idx) => {
    let sum = 0;
    for (let i = 0; i < allYs.length; i++) {
      sum += allYs[i][idx];
    }
    return sum / allYs.length;
  });

  // Calculate pooled median - find where CDF of pooled distribution = 0.5
  const dx = x[1] - x[0];
  const cdf: number[] = [];
  let sum = 0;

  // Compute CDF by integrating PDF
  for (let i = 0; i < pooledPdf.length; i++) {
    if (!isFinite(pooledPdf[i])) {
      sum += 0; // Skip NaN/Infinity values
    } else {
      sum += pooledPdf[i] * dx;
    }
    cdf.push(sum);
  }

  const cdfMax = cdf[cdf.length - 1];

  // Ensure we have valid CDF
  if (!isFinite(cdfMax) || cdfMax <= 0) {
    // Use fallback - find the x value with max PDF (mode instead of median)
    const maxPdfIdx = pooledPdf.reduce((maxIdx, val, idx, arr) =>
      val > arr[maxIdx] ? idx : maxIdx, 0);
    var pooledMedianX = x[maxPdfIdx];
  } else {
    // Normalize CDF
    const normalizedCdf = cdf.map(c => c / cdfMax);

    // Find median where CDF = 0.5
    var pooledMedianX = 0.5; // Default
    for (let i = 0; i < normalizedCdf.length - 1; i++) {
      if (normalizedCdf[i] <= 0.5 && normalizedCdf[i + 1] >= 0.5) {
        const t = (0.5 - normalizedCdf[i]) / (normalizedCdf[i + 1] - normalizedCdf[i]);
        pooledMedianX = x[i] + t * (x[i + 1] - x[i]);
        break;
      }
    }
  }

  // Add distribution lines and collect median points
  const medianPoints: { x: number; y: number }[] = [];
  const horizontalLines: Array<{ y: number; xMin: number; xMax: number }> = [];

  for (let i = 0; i < data.uniqueFittedParams.length; i++) {
    const [a, b] = data.uniqueFittedParams[i];
    const y = x.map(xi => betaPdf(xi, a, b));

    // Distribution line
    datasets.push({
      data: x.map((xi, idx) => ({ x: xi, y: y[idx] })),
      borderColor: 'rgba(128, 128, 128, 0.7)',
      backgroundColor: 'rgba(128, 128, 128, 0.7)',
      borderWidth: 0.8,
      pointRadius: 0,
      fill: false,
      tension: 0.4,
      showLine: true,
    });

    const origIdx = data.uniqueForecastIndices[i];
    const median = data.forecasts[origIdx][1];
    const clampedMedian = Math.max(0.001, Math.min(0.999, median));
    const yMedian = betaPdf(clampedMedian, a, b);

    medianPoints.push({ x: clampedMedian, y: yMedian });

    // Store horizontal line data for annotations
    horizontalLines.push({
      y: yMedian,
      xMin: Math.min(clampedMedian, pooledMedianX),
      xMax: Math.max(clampedMedian, pooledMedianX),
    });
  }

  // Add pooled distribution (make it prominent) - this is the average of all fitted distributions
  const pooledDistData = x.map((xi, idx) => ({ x: xi, y: pooledPdf[idx] }));

  datasets.push({
    label: 'Pooled Distribution',
    data: pooledDistData,
    borderColor: color75th,
    backgroundColor: color75th,
    borderWidth: 4,
    pointRadius: 0,
    fill: false,
    tension: 0.4,
    showLine: true,
    pointStyle: 'line',
    order: 1, // Higher order = drawn later = on top
  });

  // Add median scatter points
  datasets.push({
    label: 'Forecaster Medians',
    data: medianPoints,
    borderColor: 'black',
    backgroundColor: color50th,
    pointRadius: 5,
    pointBorderWidth: 0.8,
    pointStyle: 'circle',
    showLine: false,
  });

  // Add dummy datasets for legend entries for annotations
  datasets.push({
    label: 'Pooled Median',
    data: [],
    borderColor: color50th,
    borderWidth: 2.5,
    borderDash: [8, 4],
    pointStyle: 'line',
    showLine: false,
  });

  datasets.push({
    label: 'Forecaster diff to pooled median',
    data: [],
    borderColor: color50th,
    borderWidth: 1.4,
    pointStyle: 'line',
    showLine: false,
  });

    // Create annotations for vertical line and horizontal lines
    const annotations: any = {
      verticalLine: {
        type: 'line',
        scaleID: 'x',
        value: pooledMedianX,
        borderColor: color50th,
        borderWidth: 2.5,
        borderDash: [8, 4],
      },
    };

    // Add horizontal lines as separate annotations
    horizontalLines.forEach((line, idx) => {
      if (isFinite(line.y) && isFinite(line.xMin) && isFinite(line.xMax)) {
        annotations[`hline${idx}`] = {
          type: 'line',
          xMin: line.xMin,
          xMax: line.xMax,
          yMin: line.y,
          yMax: line.y,
          borderColor: color50th,
          borderWidth: 1.4,
        };
      }
    });

    return {
      chartData: { datasets },
      annotations,
    };
  }, [data, x]);

  const options: any = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: true,
    aspectRatio: 4 / 3,
    animation: false, // Disable animations for smooth real-time morphing
    plugins: {
      legend: {
        display: true,
        position: 'top',
        align: 'start',
        labels: {
          usePointStyle: true,
          filter: (item: any) => item.text !== undefined && item.text !== 'undefined',
        },
      },
      title: {
        display: true,
        text: 'Between-Forecaster Disagreement',
        font: {
          size: 14,
          weight: 'bold',
        },
      },
      annotation: {
        clip: false,
        annotations: annotations,
      },
    },
    scales: {
      x: {
        type: 'linear',
        title: {
          display: true,
          text: 'Forecast',
          font: {
            size: 12,
            weight: 'bold',
          },
        },
        min: -0.05,
        max: 1.05,
      },
      y: {
        type: 'linear',
        display: false,
        min: 0,
        max: 7, // Fixed scale for consistent visual comparison
      },
    },
  }), [annotations]);

  return <Line data={chartData} options={options} />;
}
