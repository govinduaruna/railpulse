// Checks the live-status mapping with a RailRadar-shaped fixture and the estimated mode.
// Run with: node scripts/live-check.ts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { estimatedStatus, liveFromRailRadar, type RRLive } from "../lib/live-map.ts";
import type { ModelFile, Train } from "../lib/model-core.ts";

const read = (name: string) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url), "utf8"));
const model: ModelFile = read("model.json");
const train: Train = read("trains.json").find((t: Train) => t.number === "12951");

// Mumbai Rajdhani standing at Vadodara (BRC) 25 minutes late; Surat was 10 minutes late.
const rr: RRLive = {
  trainNumber: "12951",
  startDate: "2026-12-17",
  lastUpdatedAt: "2026-12-17T21:40:00+05:30",
  status: "running",
  trackingMode: "real-time",
  delayMinutes: 25,
  currentLocation: { stationCode: "BRC", sequence: 30, status: "at-station", distanceFromOriginKm: 392, speedKmh: 0, delayMinutes: 25 },
  route: [
    { sequence: 1, stationCode: "MMCT", status: "departed", delayDeparture: 0 },
    { sequence: 5, stationCode: "BVI", status: "departed", delayArrival: 4 },
    { sequence: 20, stationCode: "ST", status: "departed", delayArrival: 10 },
    { sequence: 30, stationCode: "BRC", status: "at-station", delayArrival: 25 },
    { sequence: 50, stationCode: "RTM", status: "upcoming" },
    { sequence: 52, stationCode: "NAD", status: "upcoming" },
    { sequence: 70, stationCode: "KOTA", status: "upcoming" },
    { sequence: 99, stationCode: "NDLS", status: "upcoming" },
  ],
  exceptions: [],
};

const live = liveFromRailRadar(model, train, rr, new Date("2026-12-17T16:10:00Z"));
assert.equal(live.mode, "live");
assert.deepEqual(live.observed, { station: "BRC", delay: 25, prevDelay: 10 });
assert.deepEqual(live.stations.filter((s) => s.passed).map((s) => s.code), ["MMCT", "BVI", "ST", "BRC"]);
assert.equal(live.stations.find((s) => s.code === "ST")?.actualDelay, 10);
const ahead = live.stations.filter((s) => !s.passed);
assert.deepEqual(ahead.map((s) => s.code), ["RTM", "NAD", "KOTA", "NDLS"]);
assert.ok(ahead.every((s) => s.predictedDelay !== null && s.etaIso?.startsWith("2026-12-18")));
assert.equal(live.position.nextStation, "RTM");
console.log("live mapping ok:", ahead.map((s) => `${s.code} +${s.predictedDelay}m`).join(", "));

const done = liveFromRailRadar(model, train, { ...rr, status: "completed", currentLocation: { sequence: 99, distanceFromOriginKm: 1384 } },
  new Date("2026-12-18T03:30:00Z"));
assert.equal(done.phase, "completed");
assert.equal(done.observed, null);
assert.equal(done.position.status, "arrived");

// 12951 leaves Mumbai Central at 17:00 IST and reaches New Delhi at 08:32 IST the next day.
for (const [iso, phase, status] of [
  ["2026-12-17T10:00:00Z", "upcoming", "not-started"],
  ["2026-12-17T16:30:00Z", "running", "between"],
  ["2026-12-18T05:30:00Z", "running", "arrived"],
] as const) {
  const est = estimatedStatus(model, train, new Date(iso), "test");
  assert.equal(est.phase, phase, iso);
  assert.equal(est.position.status, status, iso);
}
console.log("estimated mode ok");
