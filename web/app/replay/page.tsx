import type { Metadata } from "next";
import Replay, { type ReplayRun } from "@/components/Replay";
import { PageHeader } from "@/components/ui";
import { trainSummaries } from "@/lib/catalog";
import replays from "@/data/replays.json";

export const metadata: Metadata = { title: "Replay a journey" };

export default function ReplayPage() {
  return (
    <div>
      <PageHeader kicker="Replay · hold-out runs" title="Watch the forecast learn as the train moves">
        These are real runs from the last 90 days of data, which the model never saw during training. Step through each journey to
        see the forecast made at every station, how it compares with what actually happened, and how it beats the timetable and
        the naive &quot;delay stays the same&quot; rule.
      </PageHeader>
      <Replay runs={replays as ReplayRun[]} trains={trainSummaries} />
    </div>
  );
}
