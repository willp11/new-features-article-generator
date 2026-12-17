---
name: feature-showcase
description: Turn a #new-features Slack post into a marketing article page with a Remotion demo video captured from staging. Use when the user pastes a Slack link to a feature announcement and asks for an article, showcase, demo video or marketing page.
---

# Feature showcase

Turn one Slack post into `out/<slug>/index.html`: a marketing article with an embedded demo video. Six stages, each writing a file the next reads, so any stage can be rerun alone. `examples/mock-bulk-export/` is a complete worked run: read its `capture.ts`, `props.json` and `article.md` before writing your own.

## Before you start

- `.auth/staging.json` must exist. If it does not, ask the user to run `pnpm auth` (it opens a browser for them to sign in to staging). Never ask for or type a password.
- `.env` must set `STAGING_URL`.
- Never post, reply, react or send anything in Slack. Read only.

## 1. Brief → `out/<slug>/brief.json`

A Slack link looks like `https://<workspace>.slack.com/archives/C0123ABCD/p1734400000123456`.

- Channel ID = the segment after `/archives/`.
- Message timestamp = the digits after `p`, with a dot before the last 6: `1734400000.123456`.
- If the link has `?thread_ts=…`, the message is a reply: read that thread and find the message by its timestamp.

Read the message with `slack_read_thread` (channel ID and message timestamp). Replies in the thread can add detail, so read those too. For each image attached to the post, try `slack_read_file` and save it to `out/<slug>/slack/`. If images can't be fetched, ask the user to save them there and wait.

Write `brief.json`:

```json
{
  "slug": "bulk-export",
  "name": "Bulk export",
  "valueProp": "Export every result in a search to CSV in one click",
  "slackUrl": "<the link>",
  "startUrl": "/search",
  "steps": ["Run a search", "Select all results", "Click Export"],
  "referenceShots": ["slack/1.png", "slack/2.png"]
}
```

The slug is the feature name in kebab case. If the post doesn't say what the feature does or how to use it, ask the user. Don't guess.

## 2. Explore (Playwright MCP)

The Playwright MCP browser is already signed in to staging from the saved session, with a 1920×1080 viewport. Open `STAGING_URL` + `startUrl` and follow the brief's steps. The Slack screenshots are your target: each step should reach a screen that matches one of them.

- Note a stable locator for every element you use. Prefer `getByRole`, `getByLabel`, `getByText` and `getByTestId` over CSS selectors.
- Pick data that looks good on camera: a realistic search, results that fill the screen.
- Staging is shared. Ask before anything destructive or outward-facing: deleting, sending emails, inviting users.

Exploration is never filmed. Take as long as you need.

## 3. Capture → `out/<slug>/capture.ts`, `shots/`, `manifest.json`

Write a deterministic Playwright script that replays the path, using `capture/snap.ts`:

```ts
import { stagingUrl } from "../../capture/env.ts";
import { startCapture } from "../../capture/snap.ts";

const { page, snap, finish } = await startCapture({ outDir: "out/bulk-export", baseURL: stagingUrl() });
await page.goto("/search?q=solar+panel+mounting");
await snap("results", { hint: "Search results for a query" });

const selectAll = page.getByRole("checkbox", { name: "Select all" });
await snap("select-all", { focus: selectAll, action: "click", hint: "Select every result" });
await selectAll.click();
// ...
await finish();
```

Run it with `pnpm tsx out/<slug>/capture.ts`.

- **Snap before the action.** Each snap shows the element about to be used. The video moves the cursor to `focus` and plays the click, and the next snap shows the result.
- Aim for 4–8 snaps: an overview, one per meaningful step, and the final result.
- Open every screenshot with Read and check it. No spinners, skeletons, empty states, error toasts or cookie banners, and the right data on screen. Fix the script and rerun until every shot is clean.

## 4. Video → `out/<slug>/props.json`, `demo.mp4`

Map `manifest.json` to `props.json`. The schema is `video/src/schema.ts`.

- `title`: the feature name, at most 40 characters. `subtitle`: the value prop.
- One scene per snap, with:
  - `image`: the snap's image path.
  - `caption`: at most 60 characters, sentence case, starting with a verb, saying what the viewer gains ("Select every result at once").
  - `cursor`: `{ "to": <centre of focus>, "click": <action is click> }`. Leave it out when there's no focus.
  - `zoom`: the focus box padded generously, about 16:9 and at least 800×450, so the zoom stays under about 2.4×. Leave it out for overview and result shots, which work best full frame.
  - `durationInFrames`: 105 (3.5 s) for scenes with a click, 75–90 for scenes without. At 30fps the whole video should be 30–45 s.
- `outro.cta`: for example "Available now in Search".

Run `pnpm render <slug> --stills`. It writes `stills/intro.png`, one still per scene taken after the click, and `stills/outro.png`. Check that the title and CTA fit on their cards, then open each scene still and check:

- The caption doesn't cover the focus element. Captions sit in the bottom ~200px of the frame. If one does, shift the zoom region down so the focus sits higher.
- The cursor lands on the element.
- The zoom frames the element with context around it.

Then run `pnpm render <slug>` to write `demo.mp4`.

## 5. Article → `out/<slug>/article.md`, `index.html`

```markdown
---
title: Export every search result in one click
summary: One sentence on what the feature does and who it is for.
date: 2026-12-17
video: demo.mp4
---
```

The page shows the date, title and a byline. Add `author: <name>` only if the user names one; it defaults to "The Clerq team". `summary` goes in the page's meta description, not on the page.

Body, 300–500 words, in this structure:

- An opening paragraph on the problem and the outcome.
- `## How it works`: numbered steps matching the video.
- `## Why it matters`: who benefits and when.
- `## Get started`: where to find it.

Embed 1–2 screenshots from `shots/` with markdown images.

Claim only what the Slack post states or what you saw on staging. No numbers, customer names or roadmap promises that the post doesn't contain. Write in a plain, confident, specific voice, not hype.

Run `pnpm page <slug>` to write `index.html`.

## 6. Verify

Serve the run folder with `python3 -m http.server 4321 -d out/<slug>` in the background. Open `http://localhost:4321/` with Playwright MCP, check that the page lays out and the video plays, take a screenshot, then stop the server. Report the path to `index.html` and anything you could not verify.
