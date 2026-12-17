import type { Metadata } from "next";
import Replay, { type ReplayRun } from "@/components/Replay";
import { PageHeader } from "@/components/ui";
import { trainSummaries } from "@/lib/catalog";
import replays from "@/data/replays.json";

export const metadata: Metadata = { title: "Replay a journey" };

export default function ReplayPage() {
  return (
    <div>
      <PageHeader kicker="Journey replay" title="Follow a past journey">
        Step through a test run and compare each forecast with the train’s recorded delay.
      </PageHeader>
      <Replay runs={replays as ReplayRun[]} trains={trainSummaries} />
    </div>
  );
}
