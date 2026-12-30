import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

// The source page can run on a plain static server. Deployments bundle the
// Library's scan once, so visitors load the photograph from this site.
const html = await readFile("index.html", "utf8");
const source = html.match(/src="(https:\/\/tile\.loc\.gov\/[^"]+\/4a17345v\.jpg)"/)?.[1];
if (!source) throw new Error("Missing Library of Congress photograph in index.html");

async function loadScan() {
  const mirror = source.replace("tile.loc.gov/storage-services/", "cdn.loc.gov/");
  for (const url of [source, mirror]) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const scan = sharp(Buffer.from(await response.arrayBuffer()));
      const { format, width, height } = await scan.metadata();
      if (format !== "jpeg" || width !== 821 || height !== 1024) {
        throw new Error("Unexpected format or dimensions");
      }
      return await scan.greyscale().webp({ quality: 84 }).toBuffer();
    } catch (error) {
      console.warn(`Could not load ${url}: ${error.message}`);
    }
  }
  throw new Error("Both sources for Library of Congress scan 4a17345 failed");
}

const photo = await loadScan();
const output = "images/main-reading-room.webp";
await mkdir("dist/images", { recursive: true });
await writeFile(`dist/${output}`, photo);
await writeFile("dist/index.html", html.replace(source, output));
// Deploy the public tracker without the research tables or equity estimates.
for (const file of [
  "app.js", "embeds.js", "content.json", "favicon.svg", "styles.css", "fonts",
  "activity", "exports/activity.json", "data/anthropic/activity/jurisdictions.csv",
]) {
  await cp(file, `dist/${file}`, { recursive: true });
}
