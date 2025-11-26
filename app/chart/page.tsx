import Image from "next/image";
import { Chart } from "./components/chart";
import { UncertaintyExplorer } from "./components/uncertainty_explorer";
import BetweenForecasterDisagreement from "./components/BetweenForecasterDisagreement";
import WithinForecasterUncertainty from "./components/WithinForecasterUncertainty";
import { generateForecasts } from "./utils/forecast-data";

export default function Home() {
  return (
    <h1>chart here</h1>
  );
}

// export default function Home() {
//   return (
//     <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
//         <h1 className="flex items-center justify-center max-w-xs text-3xl font-semibold leading-10 tracking-tight text-black dark:text-zinc-50">
//         YIPPEEEEEE
//         </h1>
//       <main className="flex min-h-screen w-full max-w-3xl flex-col items-center justify-between py-32 px-16 bg-white dark:bg-black sm:items-start">
//         <h1 className="flex items-center justify-center max-w-xs text-3xl font-semibold leading-10 tracking-tight text-black dark:text-zinc-50">
//           Chart
//         </h1>
//       <Chart />
//       </main>
//     </div>
//   );
// }
