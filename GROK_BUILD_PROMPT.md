I'm continuing development of an existing website called Declaude — Anthropic vs. Anthropic.

You have just imported the complete project. Work from this directory, including the source code, design assets, research, citations and build instructions. All files are present. No user upload is needed. Keep the transfer key, encrypted bundle and any local import scripts out of the repository, preview and logs.

## Project overview

Declaude is an independent investigative website examining the disconnect between Anthropic's seven publicly stated core values and its actual conduct.

The website currently contains:
- 7 core value sections
- 13 detailed case studies
- 36 real X posts from employees, executives, critics, and other relevant individuals
- 47 supporting documents and external sources
- A searchable receipts directory
- Responsive desktop and mobile layouts

The existing public deployment is available without sign-in at
https://declaude.cartersteffess.chatgpt.site/

## Your primary objective

Make sure ALL 36 X posts are actually embedding and rendering properly on the website.

The previous development environment couldn't access X's widget servers, so the embedding implementation was tested with simulated responses. Actual live rendering still needs to be verified.

## Step 1 — Understand the existing project

Read the README and inspect the project before making changes.

Pay particular attention to:
- embeds.js — X embedding implementation
- research/x-posts.json — all 36 original post URLs and metadata
- research/x-posts.csv — downloadable post index
- research/anthropic-vs-anthropic.md — underlying research
- content/sources.json — supporting documents
- template.html — website structure
- build.mjs — static site generator
- site.js — interactive functionality
- style.css — visual design

Use Node.js 22 or newer. Run `npm ci`, `npm test`, and `npm run dev`. The development server listens on port 3000 by default. Edit the original generator, templates, research or scripts as needed. The build regenerates `index.html`. Keep all 36 IDs as strings, since they exceed JavaScript’s safe integer range.

Test both the normal reading experience and `/?check-embeds=1` in your build. The latter attempts all 36 widgets and reports their dimensions. For comparison, the original public checker is at https://declaude.cartersteffess.chatgpt.site/?check-embeds=1

## Step 2 — Verify every X post

Use your browser and any native X access available to you to verify each of the 36 posts individually.

For every post, confirm that:
- The original URL and post ID are correct.
- The post exists and is publicly accessible.
- The author, date, and content match the research.
- The official X widget loads successfully.
- The actual post content is visible inside the widget.
- Images, videos, and quoted posts display correctly where applicable.
- The embed works on desktop and mobile.

Inspect the rendered website visually. A successful JavaScript callback, an iframe existing in the DOM, or an element having dimensions is insufficient proof that the actual post is visible.

Do not use mocked responses as evidence of successful live embedding.

## Step 3 — Fix embedding problems

Diagnose and resolve any problems involving:
- X's official widgets.js implementation
- Content Security Policy or iframe restrictions
- Lazy loading and IntersectionObserver behavior
- Hidden containers and horizontal post carousels
- Widget initialization timing
- Rate limiting or excessive concurrent requests
- Mobile sizing, clipping, and layout shifts
- Posts failing to load after navigation or scrolling
- Hosting restrictions that prevent third-party embeds

Use X's official embedding system wherever possible.

If a post has been deleted, made private, or is genuinely unavailable, retain its verified excerpt, original link, and supporting source. Clearly distinguish unavailable posts from live embeds.

Never fabricate a post, manufacture a screenshot, or silently substitute a different post.

## Step 4 — Preserve the existing website

I like the current design and editorial direction. Please preserve:
- The visual identity and illustrations
- Typography, colors, and overall aesthetic
- All seven core value sections
- The critical, investigative tone
- Existing research and citations
- Navigation and responsive behavior
- The receipts directory

Do not redesign the website from scratch. Make targeted improvements where needed to ensure the embeds look polished and function correctly.

The website should feel like a professional investigative editorial publication with compelling evidence throughout.

## Step 5 — Test and deploy

Run the existing automated tests and perform real browser testing.

Deploy a working preview in Grok Build where I can inspect the website and its actual X embeds. Keep the diagnostic page available. Keep the original ChatGPT-hosted deployment unchanged. Serve only the build output in `dist/`.

Provide a final verification report containing:
- Total posts checked out of 36
- Number of fully functioning live embeds
- Number of unavailable or deleted posts
- Number of unresolved embedding errors
- A result for every original URL on desktop and mobile, with reasons for failures or unverified results. A blocked browser or network cannot establish that a post was deleted.
- A summary of the changes you made
- The live website URL

Please work autonomously through implementation, debugging, testing, and deployment. Don't stop after reviewing the code or proposing a plan.

The acceptance criterion is 36 out of 36 genuine, visibly rendered X embeds, unless a specific post is demonstrably unavailable. If your environment prevents live verification, explicitly disclose that limitation and identify which posts remain unverified. Preserve the existing excerpts and links even when X is unavailable.
