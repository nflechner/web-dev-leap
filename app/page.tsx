"use client";

import UncertaintyExplorer from './chart/components/UncertaintyExplorer';

export default function Home() {
  return (
    <div className="min-h-screen bg-white p-8">
      <h1 className="text-3xl font-bold mb-8 text-center">
        Uncertainty Visualization Explorer
      </h1>

      <div className="max-w-7xl mx-auto">
        <UncertaintyExplorer />
      </div>
    </div>
  );
}

  
//   return (
//     <div className="min-h-screen bg-white p-8">
//       <h1 className="text-3xl font-bold mb-8 text-center">
//         Uncertainty Visualizations
//       </h1>

//       <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-7xl mx-auto">
//         <div className="bg-white border border-gray-200 rounded-lg p-6">
//           <MedianIQR data={data1} />
//         </div>

//         <div className="bg-white border border-gray-200 rounded-lg p-6">
//           <MedianQuantiles data={data2} />
//         </div>

//         <div className="bg-white border border-gray-200 rounded-lg p-6">
//           <WithinForecasterUncertainty data={data3} />
//         </div>

//         <div className="bg-white border border-gray-200 rounded-lg p-6">
//           <BetweenForecasterDisagreement data={data4} />
//         </div>
//       </div>
//     </div>
//   );
// }
