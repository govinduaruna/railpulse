// Checks that the TypeScript model reproduces the Python predictions exported in data/parity.json.
// Run with: node scripts/parity.ts
import { readFileSync } from "node:fs";
import { forecast, predictRegressor, type ModelFile, type Train } from "../lib/model-core.ts";

const read = (name: string) => JSON.parse(readFileSync(new URL(`../data/${name}`, import.meta.url), "utf8"));
const model: ModelFile = read("model.json");
const trains: Train[] = read("trains.json");
const parity = read("parity.json");

let worst = 0;
for (const r of parity.rows) {
  const delay = r.x[3] as number;
  const got = {
    ml: delay + predictRegressor(model.models.median, r.x),
    lower: delay + predictRegressor(model.models.lower, r.x),
    upper: delay + predictRegressor(model.models.upper, r.x),
  };
  got.lower = Math.min(got.lower, got.ml);
  got.upper = Math.max(got.upper, got.ml);
  for (const k of ["ml", "lower", "upper"] as const) worst = Math.max(worst, Math.abs(got[k] - r[k]));
}
console.log(`feature rows: ${parity.rows.length}, max abs difference ${worst.toExponential(2)} min`);

let mismatches = 0;
for (const c of parity.cases) {
  const train = trains.find((t) => t.number === c.train)!;
  const rows = forecast(model, train, c.station, c.delay, c.runDate, c.prevDelay);
  c.forecast.forEach((expected: Record<string, number | string>, i: number) => {
    const got = rows[i];
    const same =
      got.station === expected.station &&
      got.predictedDelay === expected.predicted_delay_min &&
      got.delayLow === expected.delay_low_min &&
      got.delayHigh === expected.delay_high_min &&
      got.eta === expected.eta;
    if (!same) {
      mismatches++;
      console.log("MISMATCH", c.train, c.station, expected, got);
    }
  });
}
console.log(`forecast cases: ${parity.cases.length}, mismatched rows: ${mismatches}`);
if (worst > 1e-6 || mismatches > 0) process.exit(1);
