import { Suspense } from "react";
import SiteHeader from "@/components/SiteHeader";
import { ResultsSkeleton } from "@/components/results/ResultsView";
import { TeeTimesProvider } from "@/hooks/useTeeTimes";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      {/* Fetched tee times live here so they survive moving between the list and a course. */}
      <TeeTimesProvider>
        {/* The results read the search from the URL, which is only known in the browser. */}
        <Suspense fallback={<ResultsSkeleton />}>{children}</Suspense>
      </TeeTimesProvider>
    </>
  );
}
