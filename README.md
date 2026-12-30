# declaude

Static site for [effectiveauthoritarianism.org](https://effectiveauthoritarianism.org). It quotes Anthropic’s stated mission and values, then sets each value against sourced examples from the public record.

## Run locally

From the repo root:

```bash
python3 -m http.server 4173
```

Then open [http://localhost:4173](http://localhost:4173). A local server is required because the page loads `content.json`.

## Edit the content

All page copy lives in [`content.json`](content.json):

- `mission` — Anthropic’s labeled mission sentence, source link, and the note shown in the sources section
- `valuesIntro` — the line above the value bar
- `values` — each value’s short label, word-for-word statement, “What they do…” intro, and examples

Each example keeps its `title`, `status` label, full `body`, and `sources`. It also has:

- `takeaway` — one or two sentences that summarize the body and keep essential context visible
- `keyFact` and `keyFactLabel` — the fact shown in the left column
- `statusType` — one of `court`, `statement`, `policy`, or `allegation`
- `sources[].chip` — the short name on the source chip; `label` remains the chip’s accessible name

If a value has no well-supported counterexample, leave `examples` empty and explain why in `gap`.

After editing, reload the local page and click through every value. Keep quotes exact, link every factual claim, and label allegations, lawsuits, and settlements separately from court findings.

## Deploy

The Vercel project `declaude` deploys this repository from `main`. The site is static HTML, CSS, and JavaScript, so no build step is required. Do not merge unreviewed example copy to `main`.
