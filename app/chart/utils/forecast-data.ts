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

// Fast method-of-moments approximation for beta distribution
function fitBetaFast(q25: number, q50: number, q75: number): [number, number] {
  // Use median and IQR to estimate parameters
  const median = q50;
  const iqr = q75 - q25;

  // Better approximation: mean ≈ median for beta distributions
  const mean = Math.max(0.01, Math.min(0.99, median));

  // IQR to variance conversion - improved formula
  // For beta distribution, IQR ≈ 1.35 * sqrt(variance) is a better approximation
  // So variance ≈ (IQR / 1.35)^2
  const estimatedStdDev = iqr / 1.35;
  let variance = estimatedStdDev * estimatedStdDev;

  // Clamp variance to valid range for beta distribution
  const maxVariance = mean * (1 - mean) * 0.95;
  variance = Math.max(0.0001, Math.min(maxVariance, variance));

  // Method of moments for beta distribution
  // mean = a / (a + b)
  // variance = (a * b) / ((a + b)^2 * (a + b + 1))
  const temp = (mean * (1 - mean) / variance) - 1;
  const a = Math.max(1.01, mean * temp);
  const b = Math.max(1.01, (1 - mean) * temp);

  return [a, b];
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

// Helper function to calculate median from array (fast approximate version)
function calculateMedian(values: number[]): number {
  if (values.length === 0) return 0.5;
  if (values.length === 1) return values[0];
  if (values.length === 2) return (values[0] + values[1]) / 2;

  // Fast approximate median for small arrays
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1] + sorted[mid]) / 2;
  }
  return sorted[mid];
}

// Base forecast data with pre-fitted parameters (cached)
interface BaseForecastData {
  baseQuantiles: [number, number, number][]; // Original p25, p50, p75
  baseFittedParams: [number, number][]; // Pre-fitted beta parameters
  baseMedians: number[]; // Original medians
  basePooledMedian: number; // Original pooled median
  tinyOffsets: number[]; // Pre-generated tiny random offsets
}

// Cache for base forecast data
const baseDataCache = new Map<string, BaseForecastData>();

// Generate base forecast data ONCE and cache it
function getOrCreateBaseData(nForecasters: number, seed: number): BaseForecastData {
  const cacheKey = `${nForecasters}-${seed}`;

  if (baseDataCache.has(cacheKey)) {
    return baseDataCache.get(cacheKey)!;
  }

  const rng = new SeededRandom(seed);
  const baseQuantiles: [number, number, number][] = [];

  // Generate base forecasts
  for (let i = 0; i < nForecasters; i++) {
    const center = rng.uniform(0.5, 0.9);
    const spread = rng.uniform(0.02, 0.15);
    let p25 = Math.max(0.05, Math.min(0.95, center - spread));
    let p50 = Math.max(p25 + 0.005, Math.min(0.9, center));
    let p75 = Math.max(p50 + 0.005, Math.min(0.995, center + spread));

    if (p25 >= p50) p50 = p25 + 0.005;
    if (p75 <= p50) p75 = p50 + 0.005;
    if (p75 > 0.995) p75 = 0.995;

    baseQuantiles.push([p25, p50, p75]);
  }

  // Fit beta distributions ONCE (use fast mode)
  const baseFittedParams: [number, number][] = [];
  for (let i = 0; i < nForecasters; i++) {
    const [p25, p50, p75] = baseQuantiles[i];
    const params = fitBetaToQuantiles(p25, p50, p75, false);
    baseFittedParams.push(params);
  }

  // Pre-calculate base medians and pooled median
  const baseMedians = baseQuantiles.map(q => q[1]);
  const basePooledMedian = calculateMedian(baseMedians);

  // Pre-generate tiny random offsets
  const tinyOffsets: number[] = [];
  for (let i = 0; i < nForecasters; i++) {
    tinyOffsets.push(rng.uniform(-1, 1) * 0.001);
  }

  const baseData: BaseForecastData = {
    baseQuantiles,
    baseFittedParams,
    baseMedians,
    basePooledMedian,
    tinyOffsets,
  };

  baseDataCache.set(cacheKey, baseData);
  return baseData;
}

// Generate forecasts with controllable parameters WITHOUT re-fitting
export function generateForecastsWithControls(
  nForecasters: number,
  withinUncertaintyScale: number,
  betweenDisagreementLevel: number,
  seed: number = 46,
  thorough: boolean = false
): ForecastData {
  // Get or create cached base data
  const baseData = getOrCreateBaseData(nForecasters, seed);

  // Transform quantiles based on slider values
  const transformedForecasts: [number, number, number][] = [];

  // Step 1: Apply within-forecaster uncertainty scaling
  const scaledQuantiles = baseData.baseQuantiles.map(([p25, p50, p75]) => {
    const lowerDist = p50 - p25;
    const upperDist = p75 - p50;

    let newP25 = p50 - (lowerDist * withinUncertaintyScale);
    let newP75 = p50 + (upperDist * withinUncertaintyScale);

    // Ensure IQR is bounded between 0.05 and 0.27
    let newIQR = newP75 - newP25;
    const minIQR = 0.05;
    const maxIQR = 0.27;

    if (newIQR < minIQR) {
      // Scale up to meet minimum IQR
      const scaleFactor = minIQR / newIQR;
      newP25 = p50 - (lowerDist * withinUncertaintyScale * scaleFactor);
      newP75 = p50 + (upperDist * withinUncertaintyScale * scaleFactor);
    } else if (newIQR > maxIQR) {
      // Scale down to meet maximum IQR
      const scaleFactor = maxIQR / newIQR;
      newP25 = p50 - (lowerDist * withinUncertaintyScale * scaleFactor);
      newP75 = p50 + (upperDist * withinUncertaintyScale * scaleFactor);
    }

    // Clamp to valid range [0.001, 0.999]
    newP25 = Math.max(0.001, Math.min(p50 - 0.001, newP25));
    newP75 = Math.max(p50 + 0.001, Math.min(0.999, newP75));

    return [newP25, p50, newP75] as [number, number, number];
  });

  // Step 2: Calculate new pooled median after scaling
  const scaledMedians = scaledQuantiles.map(q => q[1]);
  const pooledMedian = calculateMedian(scaledMedians);

  // Step 3: Apply between-forecaster disagreement
  for (let i = 0; i < nForecasters; i++) {
    const [p25, p50, p75] = scaledQuantiles[i];
    const lowerDist = p50 - p25;
    const upperDist = p75 - p50;

    const offsetFromPooled = p50 - pooledMedian;
    const tinyOffset = baseData.tinyOffsets[i];

    // When level > 1.0, amplify the spread (move away from pooled median)
    // When level < 1.0, reduce spread (move toward pooled median)
    // When level = 0.0, converge to pooled median (with tiny offset)
    let newP50: number;
    if (betweenDisagreementLevel < 1.0) {
      newP50 = pooledMedian +
               betweenDisagreementLevel * offsetFromPooled +
               (1 - betweenDisagreementLevel) * tinyOffset;
    } else {
      // Amplify: move away from pooled median
      newP50 = pooledMedian + betweenDisagreementLevel * offsetFromPooled;
    }

    newP50 = Math.max(0.001, Math.min(0.999, newP50));

    let newP25 = newP50 - lowerDist;
    let newP75 = newP50 + upperDist;

    newP25 = Math.max(0.001, Math.min(newP50 - 0.001, newP25));
    newP75 = Math.max(newP50 + 0.001, Math.min(0.999, newP75));

    transformedForecasts.push([newP25, newP50, newP75]);
  }

  // Fit beta distributions to transformed quantiles using fast method
  const fittedParams: [number, number][] = [];
  for (let i = 0; i < nForecasters; i++) {
    const [p25, p50, p75] = transformedForecasts[i];
    const params = fitBetaFast(p25, p50, p75);
    fittedParams.push(params);
  }

  // Deduplicate based on fitted parameters
  const uniqueAbList: [number, number][] = [];
  const uniqueForecastIndices: number[] = [];
  const seen = new Set<string>();
  const abPrecision = 7;

  for (let idx = 0; idx < nForecasters; idx++) {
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