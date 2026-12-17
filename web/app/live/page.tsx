import type { Metadata } from "next";
import TrainGrid from "@/components/TrainGrid";
import TrainSearch from "@/components/TrainSearch";
import { PageHeader } from "@/components/ui";
import { trainSummaries } from "@/lib/catalog";

export const metadata: Metadata = { title: "Live train status" };

export default function LivePage() {
  return (
    <div>
      <PageHeader kicker="Train status" title="Find your train">
        Choose a train to see its route and arrival forecasts. Without a live feed, positions are marked as estimates.
      </PageHeader>
      <TrainSearch trains={trainSummaries} />
      <div className="mt-6">
        <TrainGrid trains={trainSummaries} />
      </div>
    </div>
  );
}
