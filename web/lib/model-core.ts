// Pure TypeScript port of the scikit-learn HistGradientBoostingRegressor used by
// the Python pipeline (train_eta/model.py). No imports, so Node can run it
// directly for the parity check in scripts/parity.ts.

export type Tree = {
  feature: number[];
  threshold: (number | null)[];
  left: number[];
  right: number[];
  value: (number | null)[];
  leaf: number[];
  missingLeft: number[];
  categorical: number[];
  bitset: number[];
  leftBitsets: number[][];
};

export type Regressor = {
  baseline: number;
  categories: number[][];
  knownBitsets: number[][];
  fIdxMap: number[];
  trees: Tree[];
};

export type ModelFile = {
  features: string[];
  categorical: string[];
  interval: [number, number];
  trainedThrough: string;
  encodings: { train: Record<string, number>; category: Record<string, number>; zone: Record<string, number> };
  models: { median: Regressor; lower: Regressor; upper: Regressor };
};

export type Station = {
  code: string;
  name: string;
  km: number;
  sched: number;
  hist: number;
  recent: number | null;
  p10: number;
  p50: number;
  p90: number;
  onTimePct: number;
};

export type Train = {
  number: string;
  name: string;
  category: string;
  zone: string;
  runningDays: string | null;
  km: number;
  runs: number;
  meanDelay: number;
  medianDelay: number;
  onTimePct: number;
  stations: Station[];
};

export type ForecastRow = {
  station: string;
  stationName: string;
  km: number;
  scheduled: string;
  scheduledMinutes: number;
  predictedDelay: number;
  delayLow: number;
  delayHigh: number;
  eta: string;
  etaIso: string;
  historicalAvgDelay: number;
  onTimePct: number;
};

const inBitset = (bitsets: number[][], row: number, value: number) =>
  ((bitsets[row][Math.floor(value / 32)] >>> value % 32) & 1) === 1;

/** Ordinal-encode the categorical columns exactly as sklearn's internal OrdinalEncoder does. */
function encode(reg: Regressor, x: number[]): number[] {
  const out = x.slice();
  reg.categories.forEach((cats, i) => {
    const idx = cats.indexOf(x[i]);
    out[i] = idx >= 0 ? idx : NaN;
  });
  return out;
}

function predictTree(t: Tree, reg: Regressor, x: number[]): number {
  let node = 0;
  while (!t.leaf[node]) {
    const v = x[t.feature[node]];
    if (Number.isNaN(v)) {
      node = t.missingLeft[node] ? t.left[node] : t.right[node];
    } else if (t.categorical[node]) {
      const cat = v & 0xff;
      if (inBitset(t.leftBitsets, t.bitset[node], cat)) node = t.left[node];
      else if (inBitset(reg.knownBitsets, reg.fIdxMap[t.feature[node]], cat)) node = t.right[node];
      else node = t.missingLeft[node] ? t.left[node] : t.right[node];
    } else {
      node = v <= (t.threshold[node] as number) ? t.left[node] : t.right[node];
    }
  }
  return t.value[node] as number;
}

/** Raw prediction for one feature row; null means missing. */
export function predictRegressor(reg: Regressor, row: (number | null)[]): number {
  const x = encode(reg, row.map((v) => (v === null || v === undefined ? NaN : v)));
  let total = reg.baseline;
  for (const t of reg.trees) total += predictTree(t, reg, x);
  return total;
}

export function clock(minutes: number): string {
  const m = Math.round(minutes);
  const day = Math.floor(m / 1440);
  const rest = m - day * 1440;
  const hh = String(Math.floor(rest / 60)).padStart(2, "0");
  const mm = String(rest % 60).padStart(2, "0");
  return `${hh}:${mm} (Day ${day + 1})`;
}

/** ISO timestamp in IST for a run that left its origin on runDate (YYYY-MM-DD). */
export function istIso(runDate: string, minutes: number): string {
  const start = Date.parse(`${runDate}T00:00:00+05:30`);
  const t = new Date(start + Math.round(minutes) * 60000 + 5.5 * 3600000);
  return t.toISOString().replace("Z", "+05:30").replace(".000", "");
}

/** Python-compatible rounding (round half to even) for whole minutes. */
const roundHalfEven = (v: number): number => {
  const r = Math.round(v);
  const out = Math.abs(v % 1) === 0.5 && r % 2 !== 0 ? r - 1 : r;
  return out === 0 ? 0 : out;
};

/** ETA at each later reporting station, given the delay just observed at `stationCode`. */
export function forecast(
  model: ModelFile,
  train: Train,
  stationCode: string,
  delay: number,
  runDate: string,
  prevDelay: number | null = null,
): ForecastRow[] {
  const pos = train.stations.findIndex((s) => s.code === stationCode);
  if (pos < 0) throw new Error(`${stationCode} is not a reporting station of train ${train.number}`);
  const obs = train.stations[pos];
  const date = new Date(`${runDate}T00:00:00Z`);
  const dow = (date.getUTCDay() + 6) % 7;
  const month = date.getUTCMonth() + 1;
  const n = (v: number | null | undefined) => (v === null || v === undefined ? null : v);
  const sub = (a: number | null, b: number | null) => (a === null || b === null ? null : a - b);

  return train.stations.slice(pos + 1).map((s, k) => {
    const row: (number | null)[] = [
      model.encodings.train[train.number] ?? -1,
      model.encodings.category[train.number] ?? -1,
      model.encodings.zone[train.number] ?? -1,
      delay,
      prevDelay === null ? 0 : delay - prevDelay,
      obs.km,
      s.km - obs.km,
      s.sched - obs.sched,
      k + 1,
      obs.km / train.km,
      train.km,
      Math.floor((s.sched % 1440) / 60),
      dow,
      month,
      n(obs.hist),
      n(s.hist),
      sub(n(s.hist), n(obs.hist)),
      n(obs.recent),
      n(s.recent),
      sub(n(s.recent), n(obs.recent)),
    ];
    const median = delay + predictRegressor(model.models.median, row);
    const lower = Math.min(delay + predictRegressor(model.models.lower, row), median);
    const upper = Math.max(delay + predictRegressor(model.models.upper, row), median);
    return {
      station: s.code,
      stationName: s.name,
      km: s.km,
      scheduled: clock(s.sched),
      scheduledMinutes: s.sched,
      predictedDelay: roundHalfEven(median),
      delayLow: roundHalfEven(lower),
      delayHigh: roundHalfEven(upper),
      eta: clock(s.sched + median),
      etaIso: istIso(runDate, s.sched + median),
      historicalAvgDelay: Math.round(s.hist * 10) / 10,
      onTimePct: s.onTimePct,
    };
  });
}
