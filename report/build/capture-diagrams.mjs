// Renders the diagrams in diagrams.html to PNG files in report/images.
import { writeFileSync } from "node:fs";
import { launch } from "./cdp.mjs";

const HTML = new URL("./diagrams.html", import.meta.url).pathname;
const OUT = new URL("../images/", import.meta.url).pathname;
const { send, evaluate, close, sleep } = await launch(9778);

try {
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 1260, height: 1400, deviceScaleFactor: 1.5, mobile: false });
  await send("Page.navigate", { url: "file://" + HTML });
  await sleep(1500);
  for (const [id, name] of [["architecture", "fig-architecture.png"], ["pipeline", "fig-pipeline.png"]]) {
    const rect = await evaluate(`(() => { const r = document.getElementById('${id}').getBoundingClientRect(); return { x: r.x, y: r.y + window.scrollY, width: r.width, height: r.height }; })()`);
    const { data } = await send("Page.captureScreenshot", { format: "png", clip: { ...rect, scale: 1 }, captureBeyondViewport: true });
    writeFileSync(OUT + name, Buffer.from(data, "base64"));
    console.log("saved", name);
  }
} finally {
  close();
}
