# Uncertainty Visualization Explorer

An interactive web application for exploring different methods of visualizing uncertainty in forecasts, based on the visualization techniques used in the LEAP paper.

## Overview

This tool demonstrates multiple approaches to understanding and visualizing uncertainty in probabilistic forecasts. When forecasters provide predictions, uncertainty comes from two main sources:

1. **Within-Forecaster Uncertainty**: How confident each individual forecaster is about their own prediction
2. **Between-Forecaster Disagreement**: How much forecasters disagree with each other

This application allows you to interactively explore these concepts through multiple visualization methods.

## Visualization Methods

The app includes several visualization approaches for understanding forecast uncertainty:

### 1. **Default View**
Shows all forecasters' distributions overlaid on the same chart along with the pooled (average) distribution, providing a comprehensive view of both individual predictions and overall agreement.

### 2. **Between-Forecaster Disagreement**
Highlights the spread between forecasters by showing the range of their median predictions, visualizing how much they disagree with each other.

### 3. **Within-Forecaster Uncertainty**
Displays the uncertainty ranges within each forecaster's predictions, showing how confident each forecaster is about their own forecast.

### 4. **Median Quantiles**
Shows the median of all forecasters' quantile predictions (25th, 50th, and 75th percentiles), providing a central tendency view of the forecast distributions.

### 5. **Median IQR**
Displays the median interquartile range (IQR) across all forecasters, showing the typical spread of the middle 50% of predictions.

## Features

- **Interactive Controls**: Adjust within-forecaster uncertainty and between-forecaster disagreement using real-time sliders
- **Multiple Visualization Modes**: Switch between different uncertainty visualization methods
- **Distribution Fitting**: See how Beta distributions are fitted to forecaster quantiles
- **Real-time Updates**: All visualizations update smoothly as you adjust parameters

## Getting Started

### Prerequisites

- Node.js (v18 or higher recommended)
- pnpm (or npm/yarn)

### Installation

```bash
# Clone the repository
git clone [your-repo-url]

# Navigate to project directory
cd web-dev-practice

# Install dependencies
pnpm install
```

### Running Locally

```bash
# Start the development server
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser to see the application.

### Building for Production

```bash
# Create an optimized production build
pnpm build

# Start the production server
pnpm start
```

## Deployment

This is a Next.js application and can be easily deployed to various platforms:

### Vercel (Recommended)
1. Push your code to GitHub
2. Import your repository at [vercel.com](https://vercel.com)
3. Vercel will automatically detect Next.js and configure settings
4. Deploy with one click

### Other Options
- **Netlify**: Similar process to Vercel
- **Railway/Render/Fly.io**: Good alternatives with free tiers

## Technology Stack

- **Next.js 16**: React framework for production
- **React 19**: UI library
- **TypeScript**: Type-safe JavaScript
- **Chart.js**: Charting library for visualizations
- **Tailwind CSS**: Utility-first CSS framework
- **pnpm**: Fast, disk space efficient package manager

## How It Works

The application:
1. Generates synthetic forecast data with configurable uncertainty parameters
2. Fits Beta distributions to forecaster quantiles (25th, 50th, 75th percentiles)
3. Visualizes the fitted distributions using various methods
4. Runs entirely client-side after initial page load for fast, responsive interactions

## Project Structure

```
app/
├── chart/
│   ├── components/
│   │   ├── UncertaintyExplorer.tsx    # Main component with controls
│   │   ├── UnifiedChartView.tsx       # Visualization renderer
│   │   ├── FittingVisualization.tsx   # Distribution fitting display
│   │   └── UncertaintySlider.tsx      # Slider control component
│   └── utils/
│       ├── forecast-data.ts           # Data generation logic
│       └── colors.ts                  # Color scheme
└── page.tsx                           # Main entry point
```

## Related Work

This visualization tool is based on methods developed for the LEAP paper, which explored different approaches to understanding and communicating uncertainty in probabilistic forecasts.

## License

[Add your license here]

## Contributing

[Add contribution guidelines if applicable]

## Contact

[Add contact information]
