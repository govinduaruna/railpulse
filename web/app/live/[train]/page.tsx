import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import LiveView from "@/components/LiveView";
import { trainSummaries } from "@/lib/catalog";

export function generateStaticParams() {
  return trainSummaries.map((t) => ({ train: t.number }));
}

export async function generateMetadata({ params }: PageProps<"/live/[train]">): Promise<Metadata> {
  const { train } = await params;
  const t = trainSummaries.find((x) => x.number === train);
  return { title: t ? `${t.number} ${t.name} live ETA` : "Train not found" };
}

export default async function LiveTrainPage({ params }: PageProps<"/live/[train]">) {
  const { train } = await params;
  const t = trainSummaries.find((x) => x.number === train);
  if (!t) notFound();
  return (
    <div className="pt-8">
      <Link href="/live" className="text-sm text-muted hover:text-accent">
        ← All trains
      </Link>
      <div className="mt-4">
        <LiveView number={t.number} name={t.name} category={t.category} />
      </div>
    </div>
  );
}
