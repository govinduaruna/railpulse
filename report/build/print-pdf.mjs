import { writeFileSync } from "node:fs";
import { launch } from "./cdp.mjs";

const [, , htmlPath, pdfPath, mode] = process.argv;
// "measure" keeps the tagged outline used to read page numbers; the final copy is untagged and much smaller.
const tagged = mode === "measure";
const { send, close, sleep } = await launch(9400 + (process.pid % 500));

try {
  await send("Page.enable");
  await send("Page.navigate", { url: "file://" + htmlPath });
  await sleep(2500);
  const { data } = await send("Page.printToPDF", {
    printBackground: true,
    preferCSSPageSize: true,
    generateDocumentOutline: true,
    generateTaggedPDF: tagged,
    displayHeaderFooter: false,
  });
  writeFileSync(pdfPath, Buffer.from(data, "base64"));
  console.log("wrote", pdfPath);
} finally {
  close();
}
