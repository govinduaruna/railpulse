// Captures screenshots of the RailPulse web app for the report figures.
// Usage: node report/build/capture-app.mjs [baseUrl]   (default http://localhost:3210)
import { writeFileSync } from "node:fs";
import { launch } from "./cdp.mjs";

const OUT = new URL("../images/", import.meta.url).pathname;
const BASE = process.argv[2] ?? "http://localhost:3210";
const { send, evaluate, close, sleep } = await launch(9777);

async function shot(path, name, { scrollTo, height = 900, before } = {}) {
  await send("Emulation.setDeviceMetricsOverride", { width: 1366, height, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: BASE + path });
  await sleep(3500);
  await evaluate("document.fonts.ready.then(() => true)");
  if (before) {
    await evaluate(before);
    await sleep(2500);
  }
  if (scrollTo) {
    await evaluate(`(() => { const el = [...document.querySelectorAll('section, h3')].find(e => e.textContent.includes(${JSON.stringify(scrollTo)})); el && el.scrollIntoView({ block: 'start' }); window.scrollBy(0, -80); })()`);
  }
  // Let count-up numbers, chart animations and the train marker finish.
  await sleep(2500);
  const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 72 });
  writeFileSync(OUT + name, Buffer.from(data, "base64"));
  console.log("saved", name);
}

try {
  await send("Page.enable");
  // Report figures use the light theme, which prints better.
  await send("Page.navigate", { url: BASE + "/" });
  await sleep(1500);
  await evaluate("localStorage.setItem('theme', 'light')");
  await shot("/", "app-home.jpg");
  await shot("/live/12951", "app-live.jpg", { height: 1000 });
  await shot("/live/12951", "app-whatif.jpg", {
    height: 1000,
    scrollTo: "Delay trajectory",
    before: `(() => {
      const sel = document.querySelector('select');
      const set = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set.call(el, v); el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); };
      set(sel, 'BRC');
      set(document.querySelector('input[type=range]'), '95');
      return true;
    })()`,
  });
  await shot("/replay", "app-replay.jpg", {
    height: 1000,
    before: `(() => { const b = document.querySelector('button[aria-label="Next station"]'); b.click(); setTimeout(() => b.click(), 300); setTimeout(() => b.click(), 600); return true; })()`,
  });
  await shot("/insights", "app-insights.jpg", { height: 1000 });
  await shot("/insights", "app-calendar.jpg", { height: 900, scrollTo: "Every run of every train" });
  await shot("/about", "app-method.jpg");
} finally {
  close();
}
