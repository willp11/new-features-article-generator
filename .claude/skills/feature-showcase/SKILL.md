---
name: feature-showcase
description: Turn a #new-features Slack post into a marketing article page with a Remotion demo video captured from staging. Use when the user pastes a Slack link to a feature announcement and asks for an article, showcase, demo video or marketing page.
---

# Feature showcase

Turn one Slack post into `out/<slug>/index.html`: a marketing article with an embedded demo video. Six stages, each writing a file the next reads, so any stage can be rerun alone. `examples/mock-bulk-export/` is a complete worked run: read its `capture.ts`, `props.json` and `article.md` before writing your own.

## Before you start

- `.auth/staging.json` must exist. If it does not, ask the user to run `pnpm auth` (it opens a browser for them to sign in to staging). Never ask for or type a password.
- `.env` must set `STAGING_URL`.
- The Playwright MCP tools (`mcp__playwright__*`) come from `.mcp.json` in the folder Claude was started in. This repo has one, and so does `/Users/will/projects`. If the tools are missing, ask the user to restart Claude in this repo.
- Never post, reply, react or send anything in Slack. Read only.

## Unattended runs

When the prompt says you're running unattended (the GitHub Actions workflow in `.github/workflows/showcase.yml`), nobody can answer you, and these rules replace the ones above and below where they differ:

- There is no Slack access. The workflow has already saved the post to `slack-inbox/thread.json` (post text, thread replies, permalink) and its images to `slack-inbox/1.png`, `2.png` and so on. Read those for the brief and copy the images to `out/<slug>/slack/`. Don't try to post to Slack: the workflow sends the result.
- Wherever this skill says to ask the user, or you would otherwise stop, write `slack-inbox/blocked.md` instead: one to three plain sentences for the person who asked, saying what's missing and what would unblock it. Then stop. Cases include a post that doesn't say what the feature does, a staging sign-in page (the saved session has expired), and a feature you can't find on staging.
- Never do anything destructive or outward-facing on staging. Find another way to show the feature, or write `blocked.md`.
- The browser runs headless. Everything else, including the verify stage, works as normal.
- When the page is built, write the slug, and nothing else, to `slack-inbox/slug`. Then write `out/<slug>/run-notes.md`: per stage, what needed retries or workarounds and where you had to guess. People read it to improve this skill.

## 1. Brief → `out/<slug>/brief.json`

A Slack link looks like `https://<workspace>.slack.com/archives/C0123ABCD/p1734400000123456`.

- Channel ID = the segment after `/archives/`.
- Message timestamp = the digits after `p`, with a dot before the last 6: `1734400000.123456`.
- If the link has `?thread_ts=…`, the message is a reply: read that thread and find the message by its timestamp.

Read the message with `slack_read_thread` (channel ID and message timestamp). Replies in the thread can add detail, so read those too. For each image attached to the post, call `slack_read_file` with its file ID. The result shows you the image and gives the path where Claude Code saved it (`[Image: source: …/tool-results/….png]`): copy that file to `out/<slug>/slack/1.png`, `2.png` and so on. Slack images are only a reference for exploring, so if one can't be fetched, carry on without it.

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

const { page, snap, snapAfter, finish } = await startCapture({ outDir: "out/bulk-export", baseURL: stagingUrl() });
await page.goto("/search?q=solar+panel+mounting");
await snap("results", { hint: "Search results for a query" });

const selectAll = page.getByRole("checkbox", { name: "Select all" });
await snap("select-all", { focus: selectAll, action: "click", hint: "Select every result" });
await selectAll.click();
await snapAfter(); // the ticked checkbox, before the next step moves on
// ...
await finish();
```

Run it with `pnpm tsx out/<slug>/capture.ts`.

- **Snap before the action.** Each snap shows the element about to be used. The video moves the cursor to `focus` and plays the click, and the next snap shows the result.
- **Snap the result when the next snap won't show it.** If the click changes something small that the next snap scrolls away or moves on from, such as a ticked checkbox, a toggled switch or an opened menu, call `await snapAfter()` straight after the action. It saves `NN-name-after.png` and the video cuts to it just after the click.
- **Scrolling.** `snap()` scrolls `focus` into view only if it is off screen. To control what's in view, pass `scroll`: `{ block: "center" }` to centre the focus, or `{ to: <locator>, block: "start" }` to scroll another element to the top of its scroll container, for example the first row you just changed so it stays in shot.
- `snap()` moves the mouse out of the viewport before each shot, so the script's own clicks don't leave hover states behind. Pass `keepPointer: true` when the hover is the point, for example a tooltip.
- Aim for 4–8 snaps: an overview, one per meaningful step, and the final result.
- Open every screenshot with Read and check it. No spinners, skeletons, empty states, error toasts or cookie banners, and the right data on screen. Fix the script and rerun until every shot is clean.

## 4. Video → `out/<slug>/props.json`, `demo.mp4`

Map `manifest.json` to `props.json`. The schema is `video/src/schema.ts`.

- `title`: the feature name, at most 40 characters. `subtitle`: the value prop.
- One scene per snap, with:
  - `image`: the snap's image path.
  - `afterImage`: the step's `after` path, when it has one.
  - `caption`: at most 60 characters, sentence case, starting with a verb, saying what the viewer gains ("Select every result at once").
  - `cursor`: `{ "to": <centre of focus>, "click": <action is click> }`. Leave it out when there's no focus.
  - `zoom`: the focus box padded generously, about 16:9 and at least 800×450, so the zoom stays under about 2.4×. Leave it out for overview and result shots, which work best full frame.
  - `durationInFrames`: 135–165 (4.5–5.5 s) for scenes with a click, so the result stays on screen after it, and 90–120 for scenes without. Give more time to screens with text to read.
- At 30fps the intro and outro add 4.5 s, so 5–8 scenes make a 25–45 s video. If it comes out shorter, add a snap rather than stretching scenes past about 6 s.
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

Embed 1–2 screenshots from `shots/` with markdown images. Full-frame shots are hard to read at article width, so crop them to the part that matters: add `#crop=x,y,width,height` to the image path, in viewport pixels like a zoom box, for example `![Ticking the new fields](shots/03-grants.png#crop=560,150,960,540)`. The scene's `zoom` box is usually a good crop.

Claim only what the Slack post states or what you saw on staging. No numbers, customer names or roadmap promises that the post doesn't contain. Write in a plain, confident, specific voice, not hype.

Run `pnpm page <slug>` to write `index.html`.

## 6. Verify

Serve the run folder with `python3 -m http.server 4321 -d out/<slug>` in the background. Open `http://localhost:4321/` with Playwright MCP, check that the page lays out and the video plays, take a screenshot, then stop the server. Report the path to `index.html` and anything you could not verify.
