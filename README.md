# Declaude

An independent, static investigation of Anthropic’s seven published values.
The research covers public evidence through December 29, 2026.

## Local use

Open `index.html` with the adjacent assets, or use Node.js 22+ and npm.

```sh
npm ci
npm run dev
```

The local server uses port 3000 by default. Set `PORT` to change it. Run
`npm test` to rebuild and check the published content and links.

## Distribution

- `npm run build` writes the root HTML and assembles the static site in `dist/`.
  A static web host only needs the contents of that directory.
- `npm run standalone` also creates `Declaude.html`, a portable copy with
  fonts, artwork, the post index and site scripts embedded.

## Editorial sources

The generator reads the brief in `research/anthropic-vs-anthropic.md` and
matches links in each case to records in `research/x-posts.json`. The
documents and publisher names live in `content/sources.json`. Keep the CSV
download synchronized with the post records. The original research reading
copy is separate from the public site.

Each post uses X’s official widgets script when the post nears the viewport.
That contacts X and may load third-party media. Verified excerpts, context,
original URLs and source copies remain available if embeds are blocked.
Using the public URLs for sharing requires hosting the site.

The illustration was generated for this project. Newsreader, DM Sans and IBM
Plex Mono are bundled locally with their SIL Open Font Licenses in
`assets/fonts/`.

## Continuing in Grok Build

Use this folder as the project root. Run the commands under Local use for a
development server. Edit `template.html`, `style.css`, `site.js`, and
`embeds.js` for design and behavior. The generator replaces `index.html` on
each build. Edit the files under Editorial sources for article changes.
No API key or hosting credentials are needed.

## Checking X posts

Open `/?check-embeds=1` on the running site to try all 36 official X widgets,
three at a time. The report links to each post. "Widget" means X returned an
element with visible dimensions. Inspect the post to confirm its contents.
"Excerpt" means the original sourced excerpt stayed in place. Check network
access to X and any browser privacy settings if every post shows an excerpt.
Use "Exit check" to return to the normal page, where posts load near the
viewport.
