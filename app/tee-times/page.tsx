import type { Metadata } from "next";
import ResultsView from "@/components/results/ResultsView";

export const metadata: Metadata = { title: "Tee times" };

export default function Page() {
  return <ResultsView />;
}
