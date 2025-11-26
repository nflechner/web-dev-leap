// Beta distribution utilities

// Gamma function approximation using Lanczos approximation
function gamma(z: number): number {
  const g = 7;
  const C = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028,
    771.32342877765313, -176.61502916214059, 12.507343278686905,
    -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7
  ];

  if (z < 0.5) {
    return Math.PI / (Math.sin(Math.PI * z) * gamma(1 - z));
  }

  z -= 1;
  let x = C[0];
  for (let i = 1; i < g + 2; i++) {
    x += C[i] / (z + i);
  }

  const t = z + g + 0.5;
  return Math.sqrt(2 * Math.PI) * Math.pow(t, z + 0.5) * Math.exp(-t) * x;
}

// Beta function
function betaFunc(a: number, b: number): number {
  return (gamma(a) * gamma(b)) / gamma(a + b);
}

// Beta distribution PDF
export function betaPdf(x: number, a: number, b: number): number {
  if (x <= 0 || x >= 1) return 0;
  return (Math.pow(x, a - 1) * Math.pow(1 - x, b - 1)) / betaFunc(a, b);
}

// Incomplete beta function using continued fraction
function incompleteBeta(x: number, a: number, b: number): number {
  if (x === 0) return 0;
  if (x === 1) return 1;

  const lbeta = Math.log(betaFunc(a, b));
  const front = Math.exp(Math.log(x) * a + Math.log(1 - x) * b - lbeta) / a;

  const f = continuedFraction();
  return front * (f / a);

  function continuedFraction(): number {
    const maxIterations = 200;
    const epsilon = 3e-7;

    let m = 1;
    let m2 = 2;
    let aa = 1;
    let c = 1;
    let d = 1 - ((a + b) * x) / (a + 1);

    if (Math.abs(d) < 1e-30) d = 1e-30;
    d = 1 / d;
    let h = d;

    for (let i = 1; i <= maxIterations; i++) {
      const an = (m * (b - m) * x) / ((a + m2 - 1) * (a + m2));
      d = 1 + an * d;
      if (Math.abs(d) < 1e-30) d = 1e-30;
      c = 1 + an / c;
      if (Math.abs(c) < 1e-30) c = 1e-30;
      d = 1 / d;
      h = h * d * c;

      const an2 = (-(a + m) * (a + b + m) * x) / ((a + m2) * (a + m2 + 1));
      d = 1 + an2 * d;
      if (Math.abs(d) < 1e-30) d = 1e-30;
      c = 1 + an2 / c;
      if (Math.abs(c) < 1e-30) c = 1e-30;
      d = 1 / d;
      const del = d * c;
      h = h * del;

      if (Math.abs(del - 1) < epsilon) break;

      m++;
      m2 = 2 * m;
    }

    return h;
  }
}

// Beta distribution CDF
function betaCdf(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  return incompleteBeta(x, a, b);
}

// Beta distribution inverse CDF (quantile function)
function betaPpf(p: number, a: number, b: number): number {
  if (p <= 0) return 0;
  if (p >= 1) return 1;

  let x = a / (a + b);
  const epsilon = 1e-9;
  const maxIter = 100;

  for (let i = 0; i < maxIter; i++) {
    const cdf = betaCdf(x, a, b);
    const pdf = betaPdf(x, a, b);

    if (Math.abs(cdf - p) < epsilon) break;
    if (pdf === 0) break;

    x = x - (cdf - p) / pdf;
    x = Math.max(0.001, Math.min(0.999, x));
  }

  return x;
}

// Least squares fitting for beta distribution
function fitBetaToQuantiles(q25: number, q50: number, q75: number, thorough: boolean = false): [number, number] {
  const residuals = (params: [number, number]): [number, number, number] => {
    const [a, b] = params;
    if (a <= 1 || b <= 1) {
      return [1e10, 1e10, 1e10];
    }
    try {
      const predQ25 = betaPpf(0.25, a, b);
      const predQ50 = betaPpf(0.50, a, b);
      const predQ75 = betaPpf(0.75, a, b);
      return [predQ25 - q25, predQ50 - q50, predQ75 - q75];
    } catch {
      return [1e10, 1e10, 1e10];
    }
  };

  const mean = q50;
  let variance = Math.max(1e-4, Math.pow((q75 - q25) / 2.7, 2));
  if (variance >= mean * (1 - mean)) {
    variance = mean * (1 - mean) * 0.5;
  }
  const mo = mean * (mean * (1 - mean) / variance - 1);
  let aInit = Math.max(1.1, mo);
  let bInit = Math.max(1.1, (1 - mean) * (mean * (1 - mean) / variance - 1));

  let x = [Math.max(1.1, aInit), Math.max(1.1, bInit)];
  let learningRate = thorough ? 0.1 : 0.05;
  const maxIter = thorough ? 2000 : 400;
  const tolerance = thorough ? 1e-8 : 1e-6;
  let bestX = [...x];
  let bestError = Infinity;

  for (let iter = 0; iter < maxIter; iter++) {
    const res = residuals(x as [number, number]);
    const sumSq = res[0] * res[0] + res[1] * res[1] + res[2] * res[2];

    if (sumSq < bestError) {
      bestError = sumSq;
      bestX = [...x];
    }

    if (sumSq < tolerance) break;

    const epsilon = 1e-5;
    const grad = [0, 0];

    for (let i = 0; i < 2; i++) {
      const xPlus = [...x];
      xPlus[i] += epsilon;
      const resPlus = residuals(xPlus as [number, number]);
      const sumSqPlus = resPlus[0] * resPlus[0] + resPlus[1] * resPlus[1] + resPlus[2] * resPlus[2];
      grad[i] = (sumSqPlus - sumSq) / epsilon;
    }

    // Adaptive learning rate
    const xNew = [
      Math.max(1.001, Math.min(50, x[0] - learningRate * grad[0])),
      Math.max(1.001, Math.min(50, x[1] - learningRate * grad[1]))
    ];

    const resNew = residuals(xNew as [number, number]);
    const sumSqNew = resNew[0] * resNew[0] + resNew[1] * resNew[1] + resNew[2] * resNew[2];

    if (sumSqNew < sumSq) {
      x = xNew;
      if (thorough) learningRate *= 1.1; // Adaptive rate only in thorough mode
    } else {
      learningRate *= 0.5;
    }

    learningRate = Math.max(1e-6, Math.min(1.0, learningRate));
  }

  return bestX as [number, number];
}

// Simple random number generator with seed
class SeededRandom {
  private seed: number;

  constructor(seed: number) {
    this.seed = seed;
  }

  next(): number {
    this.seed = (this.seed * 9301 + 49297) % 233280;
    return this.seed / 233280;
  }

  uniform(min: number, max: number): number {
    return min + this.next() * (max - min);
  }
}

export interface ForecastData {
  uniqueFittedParams: [number, number][];
  uniqueForecastIndices: number[];
  forecasts: [number, number, number][];
}

export function generateForecasts(nForecasters: number, seed: number = 46, thorough: boolean = false): ForecastData {
  const rng = new SeededRandom(seed);
  const forecasts: [number, number, number][] = [];

  for (let i = 0; i < nForecasters; i++) {
    const center = rng.uniform(0.5, 0.9);
    const spread = rng.uniform(0.02, 0.15);
    let p25 = Math.max(0.05, Math.min(0.95, center - spread));
    let p50 = Math.max(p25 + 0.005, Math.min(0.98, center));
    let p75 = Math.max(p50 + 0.005, Math.min(0.995, center + spread));

    if (p25 >= p50) p50 = p25 + 0.005;
    if (p75 <= p50) p75 = p50 + 0.005;
    if (p75 > 0.995) p75 = 0.995;

    forecasts.push([p25, p50, p75]);
  }

  const fittedParams: [number, number][] = [];
  for (let i = 0; i < nForecasters; i++) {
    const params = fitBetaToQuantiles(forecasts[i][0], forecasts[i][1], forecasts[i][2], thorough);
    fittedParams.push(params);
  }

  const uniqueAbList: [number, number][] = [];
  const uniqueForecastIndices: number[] = [];
  const seen = new Set<string>();
  const abPrecision = 7;

  for (let idx = 0; idx < fittedParams.length; idx++) {
    const ab = fittedParams[idx];
    const abRounded = `${ab[0].toFixed(abPrecision)},${ab[1].toFixed(abPrecision)}`;
    if (!seen.has(abRounded)) {
      seen.add(abRounded);
      uniqueAbList.push(ab);
      uniqueForecastIndices.push(idx);
    }
  }

  return {
    uniqueFittedParams: uniqueAbList,
    uniqueForecastIndices,
    forecasts,
  };
}

// Helper function to calculate median from array
function calculateMedian(values: number[]): number {
  if (values.length === 0) return 0.5;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1] + sorted[mid]) / 2;
  }
  return sorted[mid];
}

// Generate forecasts with controllable within-forecaster uncertainty and between-forecaster disagreement
export function generateForecastsWithControls(
  nForecasters: number,
  withinUncertaintyScale: number,  // 0.5 to 2.0 - scales distribution widths
  betweenDisagreementLevel: number, // 0.0 to 1.0 - interpolates medians toward/away from pooled median
  seed: number = 46,
  thorough: boolean = false
): ForecastData {
  const rng = new SeededRandom(seed);

  // Step 1: Generate base forecasts with original logic
  const baseForecasts: [number, number, number][] = [];
  for (let i = 0; i < nForecasters; i++) {
    const center = rng.uniform(0.5, 0.9);
    const spread = rng.uniform(0.02, 0.15);
    let p25 = Math.max(0.05, Math.min(0.95, center - spread));
    let p50 = Math.max(p25 + 0.005, Math.min(0.98, center));
    let p75 = Math.max(p50 + 0.005, Math.min(0.995, center + spread));

    if (p25 >= p50) p50 = p25 + 0.005;
    if (p75 <= p50) p75 = p50 + 0.005;
    if (p75 > 0.995) p75 = 0.995;

    baseForecasts.push([p25, p50, p75]);
  }

  // Step 2: Apply within-forecaster uncertainty scaling
  // Keep medians fixed, scale IQR proportionally
  const scaledForecasts: [number, number, number][] = baseForecasts.map(([p25, p50, p75]) => {
    const lowerDist = p50 - p25;
    const upperDist = p75 - p50;

    let newP25 = p50 - (lowerDist * withinUncertaintyScale);
    let newP75 = p50 + (upperDist * withinUncertaintyScale);

    // Clamp to valid range
    newP25 = Math.max(0.001, Math.min(p50 - 0.001, newP25));
    newP75 = Math.max(p50 + 0.001, Math.min(0.999, newP75));

    return [newP25, p50, newP75];
  });

  // Step 3: Apply between-forecaster disagreement interpolation
  // Calculate pooled median from all current medians
  const allMedians = scaledForecasts.map(f => f[1]);
  const pooledMedian = calculateMedian(allMedians);

  const transformedForecasts: [number, number, number][] = scaledForecasts.map(([p25, p50, p75]) => {
    const lowerDist = p50 - p25;
    const upperDist = p75 - p50;

    // Interpolate median toward/away from pooled median
    const offsetFromPooled = p50 - pooledMedian;
    const tinyOffset = rng.uniform(-1, 1) * 0.001; // Prevent perfect overlap at convergence

    let newP50 = pooledMedian +
                 betweenDisagreementLevel * offsetFromPooled +
                 (1 - betweenDisagreementLevel) * tinyOffset;

    // Clamp median
    newP50 = Math.max(0.001, Math.min(0.999, newP50));

    // Maintain IQR while shifting center
    let newP25 = newP50 - lowerDist;
    let newP75 = newP50 + upperDist;

    // Ensure valid ordering with minimum gaps
    newP25 = Math.max(0.001, Math.min(newP50 - 0.001, newP25));
    newP75 = Math.max(newP50 + 0.001, Math.min(0.999, newP75));

    return [newP25, newP50, newP75];
  });

  // Step 4: Fit beta distributions and deduplicate
  const fittedParams: [number, number][] = [];
  for (let i = 0; i < nForecasters; i++) {
    const [p25, p50, p75] = transformedForecasts[i];
    const params = fitBetaToQuantiles(p25, p50, p75, thorough);
    fittedParams.push(params);
  }

  const uniqueAbList: [number, number][] = [];
  const uniqueForecastIndices: number[] = [];
  const seen = new Set<string>();
  const abPrecision = 7;

  for (let idx = 0; idx < fittedParams.length; idx++) {
    const ab = fittedParams[idx];
    const abRounded = `${ab[0].toFixed(abPrecision)},${ab[1].toFixed(abPrecision)}`;
    if (!seen.has(abRounded)) {
      seen.add(abRounded);
      uniqueAbList.push(ab);
      uniqueForecastIndices.push(idx);
    }
  }

  return {
    uniqueFittedParams: uniqueAbList,
    uniqueForecastIndices,
    forecasts: transformedForecasts,
  };
}