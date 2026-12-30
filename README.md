# declaude

Independent commentary at [effectiveauthoritarianism.org](https://effectiveauthoritarianism.org). The site compares Anthropic’s seven stated values with sourced examples from the public record.

## Run locally

From the repo root:

```bash
python3 -m http.server 4173
```

Then open [http://localhost:4173](http://localhost:4173). A local server is required because the page loads `content.json`.

## Edit the content

Edit [`content.json`](content.json):

- `introduction` — the site’s own label, headline, body and action. Keep the title and social metadata in `index.html` in sync.
- `mission` — Anthropic’s labeled mission sentence, source link and note, shown in a disclosure under Sources
- `values` — each value’s short label, word-for-word statement, editorial reading (`doIntro`, in the first evidence disclosure) and examples

Each example keeps its `title`, `status` label, full `body`, and `sources`. It also has:

- `takeaway` — one or two sentences that summarize the body and keep essential context visible
- `keyFact` and `keyFactLabel` — the highlighted fact and its qualifier
- `statusType` — one of `court`, `statement`, `policy`, or `allegation`
- `sources[].chip` — the short source link text; `label` gives the full source description

If a value has no well-supported counterexample, leave `examples` empty and explain why in `gap`.

After editing, reload the local page and click through every value. Keep quotes exact, link every factual claim, and label allegations, lawsuits, and settlements separately from court findings.

## Select and edit X posts

Posts give context, not proof. The three pairs cover the military partnership and later refusals (Global good), authors’ reactions to the book settlement (Users), and the safety-policy rewrite (Race to the top). Keep the primary evidence, including court orders, in the finding itself.

Attach a `posts` array to the single most relevant example, or omit it entirely. For each post, verify the logged-out original and enter `author`, `date` (Chicago calendar date, `YYYY-MM-DD`), `url` (`https://x.com/handle/status/ID`), a verbatim `excerpt`, and a short `context` caption. Add `preview` (`article` or `quote`) for posts with a link card or quoted post so the page reserves room while X loads. Distinguish statements from reactions, preserve chronology, and explain what the post cannot establish. Never repeat the same post under another value.

`embeds.js` loads the official X widget only as a selected value’s posts approach the viewport. No keys, backend or live feed are needed. Check the original links and visible widgets on desktop and mobile, switch away and back, then block `platform.twitter.com` and reload to check that excerpts, links and captions remain readable.

## Deploy

The Vercel project `declaude` deploys this repository from `main`. The site is static HTML, CSS, and JavaScript, so no build step is required. Do not merge unreviewed example copy to `main`.
