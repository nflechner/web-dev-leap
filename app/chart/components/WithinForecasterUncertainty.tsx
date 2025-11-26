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
import { betaPdf, ForecastData } from '../utils/forecast-data';
import { color75th } from '../utils/colors';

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

// Returns a thin line symbol for the legend
const legendLinePointStyle = (_: ScriptableContext<"line">): PointStyle => 'line';

export default function WithinForecasterUncertainty({ data }: Props) {
  const x = useMemo(() => Array.from({ length: 150 }, (_, i) => i / 149), []);

  const chartData = useMemo(() => {
    const datasets: any[] = [];

    // Add each forecaster's fitted beta distribution (hidden from legend)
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
        // hidden from legend by empty label
      });
    }

    // Construct a dummy H-Line dataset for the legend only
    // (no data, just to get the legend entry)
    datasets.push({
      label: "Within-forecaster Uncertainty",
      data: [], // empty, does not display
      borderColor: color75th,
      backgroundColor: color75th,
      borderWidth: 1.5,
      pointStyle: legendLinePointStyle,
      showLine: false,
      order: 98, // Ensure it's drawn on top in legend
    });

    // Add real H-Lines for all forecasters (all invisible to legend due to empty label)
    for (let i = 0; i < data.uniqueFittedParams.length; i++) {
      const [a, b] = data.uniqueFittedParams[i];
      const idx = data.uniqueForecastIndices[i];
      const q25 = data.forecasts[idx][0];
      const yQ25 = betaPdf(q25, a, b);

      // Find H-Line endpoint: to right, where y crosses yQ25
      const q25Index = Math.round(q25 * 149);
      let rightX = 1;
      for (let j = q25Index + 1; j < x.length - 1; j++) {
        const diff1 = betaPdf(x[j], a, b) - yQ25;
        const diff2 = betaPdf(x[j + 1], a, b) - yQ25;
        if (diff1 * diff2 < 0 || Math.abs(diff2) < 0.001) {
          if (Math.abs(diff2 - diff1) > 1e-10) {
            const frac =
              (yQ25 - betaPdf(x[j], a, b)) /
              (betaPdf(x[j + 1], a, b) - betaPdf(x[j], a, b));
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
        position: 'top',
        align: 'start',
        labels: {
          // Only show our dummy H-Line legend entry!
          filter: (item: any) =>
            (item && typeof item.text === "string" && item.text.startsWith("Within-forecaster Uncertainty")),
          usePointStyle: true,
        },
      },
      title: {
        display: true,
        text: 'Within-forecaster Uncertainty',
        font: { size: 14, weight: 'bold' as const },
      },
    },
    scales: {
      x: {
        type: 'linear' as const,
        title: {
          display: true,
          text: 'Forecast',
          font: { size: 12, weight: 'bold' as const },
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

