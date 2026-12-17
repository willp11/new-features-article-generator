# New features article generator

Turns a #new-features Slack post into a marketing article page with a demo video. Claude Code reads the post through the Slack MCP server, drives staging with Playwright to capture the feature, renders the video with [Remotion](https://www.remotion.dev/) and writes the article.

## Setup

```bash
pnpm install
pnpm exec playwright install chromium
cp .env.example .env   # then set STAGING_URL
pnpm auth              # sign in to staging in the browser that opens
```

You also need the Slack MCP server connected in Claude Code (`claude plugin install slack@claude-plugins-official`, then `/mcp` to sign in).

## Make a showcase

Run `claude` in this folder and say:

> make a showcase for https://<workspace>.slack.com/archives/C…/p…

The `feature-showcase` skill takes it from there and writes everything to `out/<slug>/`. Open `out/<slug>/index.html` to see the result.

## Commands

| Command | What it does |
| --- | --- |
| `pnpm auth` | Saves a signed-in staging session to `.auth/staging.json` |
| `pnpm tsx out/<slug>/capture.ts` | Replays a run's capture script |
| `pnpm render <slug> --stills` | Intro, outro and one still per scene, to `out/<slug>/stills/` |
| `pnpm render <slug>` | Renders `out/<slug>/demo.mp4` |
| `pnpm page <slug>` | Builds `out/<slug>/index.html` from `article.md` |
| `pnpm studio` | Opens Remotion Studio to work on the composition |

## Try it without staging

`examples/mock-bulk-export/` is a complete run against a local mock app:

```bash
pnpm tsx examples/mock-bulk-export/capture.ts
cp examples/mock-bulk-export/{props.json,article.md} out/mock-bulk-export/
pnpm render mock-bulk-export && pnpm page mock-bulk-export
```

## Branding

Colours, font and brand name live in `video/src/theme.ts` and are shared by the video and the page. Page layout is `page/template.html`.

Remotion is used under its free licence for this MVP. Using it beyond that needs a company licence.
