import { cp } from "node:fs/promises";

// Deploy the public tracker without the research tables or equity estimates.
for (const file of [
  "index.html", "app.js", "embeds.js", "content.json", "favicon.svg", "styles.css", "fonts",
  "activity", "exports/activity.json", "data/anthropic/activity/jurisdictions.csv",
]) {
  await cp(file, `dist/${file}`, { recursive: true });
}
