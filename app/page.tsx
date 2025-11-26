"use client";

import { generateForecasts } from './chart/utils/forecast-data';
import WithinForecasterUncertainty from './chart/components/WithinForecasterUncertainty';
import BetweenForecasterDisagreement from './chart/components/BetweenForecasterDisagreement';
import MedianQuantiles from './chart/components/MedianQuantiles';
import MedianIQR from './chart/components/MedianIQR';

export default function Home() {
  // const data1 = generateForecasts(20);
  // const data2 = generateForecasts(7);
  // const data3 = generateForecasts(7, 47);
  const data4 = generateForecasts(7, 11); // 43, 41, 51, 10 are kinda nice


  return (
    <div className="min-h-screen bg-white p-8">
      <h1 className="text-3xl font-bold mb-8 text-center">
        Uncertainty Visualizations
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-7xl mx-auto">
        <div className="bg-white border border-gray-200 rounded-lg p-6">
            <WithinForecasterUncertainty data={data4} />
          </div>
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <BetweenForecasterDisagreement data={data4} />
        </div>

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
