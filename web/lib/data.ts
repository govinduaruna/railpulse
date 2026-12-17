// Server-side access to the exported model and train data (web/data/*.json).
import { readFileSync } from "node:fs";
import path from "node:path";
import type { ModelFile, Train } from "./model-core";

let model: ModelFile | null = null;
let trains: Train[] | null = null;

const read = <T>(name: string): T => JSON.parse(readFileSync(path.join(process.cwd(), "data", name), "utf8")) as T;

export function getModel(): ModelFile {
  model ??= read<ModelFile>("model.json");
  return model;
}

export function getTrains(): Train[] {
  trains ??= read<Train[]>("trains.json");
  return trains;
}

export function getTrain(number: string): Train | undefined {
  return getTrains().find((t) => t.number === number);
}
