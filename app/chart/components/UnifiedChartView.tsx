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
  ScriptableContext,
  PointStyle,
} from 'chart.js';
import annotationPlugin from 'chartjs-plugin-annotation';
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
  Filler,
  annotationPlugin
);

interface Props {
  data: ForecastData;
  viewMode: 'default' | 'between' | 'within' | 'quantiles' | 'iqr';
}

// Returns a thin line symbol for the legend
const legendLinePointStyle = (_: ScriptableContext<"line">): PointStyle => 'line';

// Helper function to calculate median
function calculateMedian(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

// Helper function to calculate percentile
function calculatePercentile(values: number[], percentile: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  const index = (percentile / 100) * (sorted.length - 1);
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  const weight = index - lower;
  return sorted[lower] * (1 - weight) + sorted[upper] * weight;
}

export default function UnifiedChartView({ data, viewMode }: Props) {
  const x = useMemo(() => Array.from({ length: 150 }, (_, i) => i / 149), []);

  const { chartData, annotations } = useMemo(() => {
    switch (viewMode) {
      case 'default':
        return generateDefaultView(data, x);
      case 'between':
        return generateBetweenView(data, x);
      case 'within':
        return generateWithinView(data, x);
      case 'quantiles':
        return generateQuantilesView(data, x);
      case 'iqr':
        return generateIQRView(data, x);
      default:
        return generateDefaultView(data, x);
    }
  }, [data, viewMode, x]);

  const options: any = useMemo(() => generateOptions(viewMode, annotations), [viewMode, annotations]);

  return <Line data={chartData} options={options} />;
}

// Generate Default View: Spaghetti plot with emphasized pooled distribution
function generateDefaultView(data: ForecastData, x: number[]) {
  const datasets = [];

  // Calculate pooled distribution (same as between view)
  const allYs: number[][] = [];
  for (let i = 0; i < data.uniqueFittedParams.length; i++) {
    const [a, b] = data.uniqueFittedParams[i];
    if (!isFinite(a) || !isFinite(b) || a <= 0 || b <= 0) continue;

    const y = x.map(xi => {
      const pdf = betaPdf(xi, a, b);
      return !isFinite(pdf) ? 0 : pdf;
    });
    allYs.push(y);
  }

  if (allYs.length === 0) {
    return { chartData: { datasets }, annotations: {} };
  }

  const pooledPdf = x.map((_, idx) => {
    let sum = 0;
    for (let i = 0; i < allYs.length; i++) {
      sum += allYs[i][idx];
    }
    return sum / allYs.length;
  });

  // Add individual distributions (gray spaghetti plot)
  for (let i = 0; i < data.uniqueFittedParams.length; i++) {
    const [a, b] = data.uniqueFittedParams[i];
    const y = x.map(xi => betaPdf(xi, a, b));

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
  }

  // Add pooled distribution with EMPHASIS (thicker, more prominent than between view)
  const pooledDistData = x.map((xi, idx) => ({ x: xi, y: pooledPdf[idx] }));

  datasets.push({
    label: 'Pooled Distribution',
    data: pooledDistData,
    borderColor: color75th,
    backgroundColor: color75th,
    borderWidth: 5, // Thicker than between view (4)
    pointRadius: 0,
    fill: false,
    tension: 0.4,
    showLine: true,
    pointStyle: 'line',
    order: 1,
  });

  return { chartData: { datasets }, annotations: undefined };
}

// Generate Between-Forecaster Disagreement View
function generateBetweenView(data: ForecastData, x: number[]) {
  const datasets = [];

  // Calculate pooled distribution
  const allYs: number[][] = [];
  for (let i = 0; i < data.uniqueFittedParams.length; i++) {
    const [a, b] = data.uniqueFittedParams[i];
    if (!isFinite(a) || !isFinite(b) || a <= 0 || b <= 0) continue;

    const y = x.map(xi => {
      const pdf = betaPdf(xi, a, b);
      return !isFinite(pdf) ? 0 : pdf;
    });
    allYs.push(y);
  }

  if (allYs.length === 0) {
    return { chartData: { datasets }, annotations: {} };
  }

  const pooledPdf = x.map((_, idx) => {
    let sum = 0;
    for (let i = 0; i < allYs.length; i++) {
      sum += allYs[i][idx];
    }
    return sum / allYs.length;
  });

  // Calculate pooled median
  const dx = x[1] - x[0];
  const cdf: number[] = [];
  let sum = 0;

  for (let i = 0; i < pooledPdf.length; i++) {
    sum += isFinite(pooledPdf[i]) ? pooledPdf[i] * dx : 0;
    cdf.push(sum);
  }

  const cdfMax = cdf[cdf.length - 1];
  let pooledMedianX = 0.5;

  if (!isFinite(cdfMax) || cdfMax <= 0) {
    const maxPdfIdx = pooledPdf.reduce((maxIdx, val, idx, arr) =>
      val > arr[maxIdx] ? idx : maxIdx, 0);
    pooledMedianX = x[maxPdfIdx];
  } else {
    const normalizedCdf = cdf.map(c => c / cdfMax);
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
    horizontalLines.push({
      y: yMedian,
      xMin: Math.min(clampedMedian, pooledMedianX),
      xMax: Math.max(clampedMedian, pooledMedianX),
    });
  }

  // Add pooled distribution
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
    order: 1,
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

  // Add dummy datasets for legend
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

  // Create annotations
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

  return { chartData: { datasets }, annotations };
}

// Generate Within-Forecaster Uncertainty View
function generateWithinView(data: ForecastData, x: number[]) {
  const datasets: any[] = [];

  // Add each forecaster's fitted beta distribution
  for (let i = 0; i < data.uniqueFittedParams.length; i++) {
    const [a, b] = data.uniqueFittedParams[i];
    const y = x.map(xi => betaPdf(xi, a, b));
    datasets.push({
      label: '',
      data: x.map((xi, idx) => ({ x: xi, y: y[idx] })),
      borderColor: 'rgba(128,128,128,0.8)',
      backgroundColor: 'rgba(128,128,128,0.8)',
      borderWidth: 0.8,
      pointRadius: 0,
      fill: false,
      tension: 0.4,
      showLine: true,
    });
  }

  // Dummy H-Line for legend
  datasets.push({
    label: "Within-forecaster Uncertainty",
    data: [],
    borderColor: color75th,
    backgroundColor: color75th,
    borderWidth: 1.5,
    pointStyle: legendLinePointStyle,
    showLine: false,
    order: 98,
  });

  // Add real H-Lines
  for (let i = 0; i < data.uniqueFittedParams.length; i++) {
    const [a, b] = data.uniqueFittedParams[i];
    const idx = data.uniqueForecastIndices[i];
    const q25 = data.forecasts[idx][0];
    const yQ25 = betaPdf(q25, a, b);

    // Find H-Line endpoint
    const q25Index = Math.round(q25 * 149);
    let rightX = 1;
    for (let j = q25Index + 1; j < x.length - 1; j++) {
      const diff1 = betaPdf(x[j], a, b) - yQ25;
      const diff2 = betaPdf(x[j + 1], a, b) - yQ25;
      if (diff1 * diff2 < 0 || Math.abs(diff2) < 0.001) {
        if (Math.abs(diff2 - diff1) > 1e-10) {
          const frac = (yQ25 - betaPdf(x[j], a, b)) / (betaPdf(x[j + 1], a, b) - betaPdf(x[j], a, b));
          rightX = x[j] + frac * (x[j + 1] - x[j]);
        } else {
          rightX = x[j];
        }
        break;
      }
    }
    datasets.push({
      label: '',
      data: [
        { x: q25, y: yQ25 },
        { x: rightX, y: yQ25 },
      ],
      borderColor: color75th,
      backgroundColor: color75th,
      borderWidth: 1.5,
      pointRadius: 0,
      fill: false,
      tension: 0,
      pointStyle: 'line',
      showLine: true,
      order: 99,
    });
  }

  return { chartData: { datasets }, annotations: undefined };
}

// Generate Median Quantiles View
function generateQuantilesView(data: ForecastData, x: number[]) {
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

  // Plot all unique fitted distributions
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

    // Collect all three percentiles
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

  // Plot aggregate markers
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

  return { chartData: { datasets }, annotations: undefined };
}

// Generate Median IQR View
function generateIQRView(data: ForecastData, x: number[]) {
  const datasets = [];
  const medianScatterPoints: { x: number; y: number }[] = [];

  // Plot all unique fitted distributions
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

    // Mark the median
    const trueI = data.uniqueForecastIndices[i];
    const medianVal = data.forecasts[trueI][1];
    const yVal = betaPdf(medianVal, a, b);
    medianScatterPoints.push({ x: medianVal, y: yVal });
  }

  // Add all median scatter points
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

  return { chartData: { datasets }, annotations: undefined };
}

// Generate chart options based on view mode
function generateOptions(viewMode: string, annotations?: any) {
  const titles = {
    default: 'Default View: All Distributions + Pooled',
    between: 'Between-Forecaster Disagreement',
    within: 'Within-forecaster Uncertainty',
    quantiles: "Median of forecasters' 25th, 50th, and 75th Percentiles",
    iqr: '25th, 50th and 75th Percentiles (IQR) of Median Forecasts',
  };

  const legendFilters = {
    default: (item: any) => item.text !== undefined && item.text !== '',
    between: (item: any) => item.text !== undefined && item.text !== 'undefined',
    within: (item: any) => item.text?.startsWith("Within-forecaster"),
    quantiles: (item: any) => item.text !== undefined && item.text !== 'undefined',
    iqr: (item: any) => item.text !== undefined && item.text !== 'undefined',
  };

  return {
    responsive: true,
    maintainAspectRatio: true,
    aspectRatio: 4 / 3,
    animation: false,
    plugins: {
      legend: {
        display: true,
        position: 'top',
        align: 'start',
        labels: {
          usePointStyle: true,
          filter: legendFilters[viewMode as keyof typeof legendFilters] || legendFilters.default,
        },
      },
      title: {
        display: true,
        text: titles[viewMode as keyof typeof titles] || titles.default,
        font: {
          size: 14,
          weight: 'bold',
        },
      },
      annotation: (viewMode === 'default' || viewMode === 'between') && annotations
        ? { clip: false, annotations }
        : undefined,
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
        max: 7,
      },
    },
  };
}
