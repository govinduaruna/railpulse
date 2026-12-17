import type { Metadata } from "next";
import TrainGrid from "@/components/TrainGrid";
import TrainSearch from "@/components/TrainSearch";
import { PageHeader } from "@/components/ui";
import { trainSummaries } from "@/lib/catalog";

export const metadata: Metadata = { title: "Live train status" };

export default function LivePage() {
  return (
    <div>
      <PageHeader kicker="Live status" title={<>Pick a train to track</>}>
        Every train shows its current (or next) run with ML-forecast delays at each station ahead. With a RailRadar API key the
        position comes from live GPS; without one, RailPulse estimates it from the timetable and the train&apos;s recent runs.
      </PageHeader>
      <TrainSearch trains={trainSummaries} />
      <div className="mt-6">
        <TrainGrid trains={trainSummaries} />
      </div>
    </div>
  );
}
