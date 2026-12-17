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

## Run it from Slack

React to a #new-features post with :clapper: and the showcase is made in GitHub Actions. The person who reacted gets a DM from the bot when it starts and when the page is ready on GitHub Pages.

How it fits together:

1. **Slack app** (`slack/manifest.yml`): sends `reaction_added` events to the relay.
2. **Relay** (`relay/`): a Cloudflare Worker that checks Slack's signature and the emoji, channel and user, then starts the workflow with a `repository_dispatch`.
3. **Workflow** (`.github/workflows/showcase.yml`): saves the post with `pnpm fetch-slack`, runs the `feature-showcase` skill headlessly with Claude Code, publishes `index.html`, `demo.mp4` and `shots/` to the `gh-pages` branch, and DMs the result. When the repo is private, every run's files, including `run-notes.md` and the Claude transcript, are kept as a run artifact for 14 days. On a public repo they aren't kept, since anyone could download them.

To test without Slack's trigger, run the workflow from the Actions tab with a message link (and optionally your Slack user ID to get the DM).

### Setup

Do these in order: the relay needs the Slack app's signing secret, and Slack checks the relay's URL when you switch events on.

1. **Create the Slack app.** At https://api.slack.com/apps: Create New App > From a manifest, pick the workspace, paste `slack/manifest.yml`, then Install to Workspace. Keep two values for later: the **Signing Secret** (Basic Information > App Credentials) and the **Bot User OAuth Token**, `xoxb-…` (OAuth & Permissions). Invite the bot to #new-features (`/invite @Feature Showcase`): it only sees reactions and messages in channels it's in.
2. **Make a GitHub token for the relay.** github.com > Settings > Developer settings > Fine-grained tokens > Generate new token. Resource owner: the organization; Repository access: only this repository; Repository permissions: **Contents: Read and write** (needed for `repository_dispatch`). The organization may need to approve it.
3. **Deploy the relay** to Cloudflare Workers (a free Cloudflare account is enough). Check the channel, emoji and allowed users in `relay/wrangler.toml` first. `wrangler login` opens a browser to sign in, and the first deploy asks you to pick a `workers.dev` subdomain.

   ```bash
   cd relay
   npx wrangler login
   npx wrangler deploy
   npx wrangler secret put SLACK_SIGNING_SECRET
   npx wrangler secret put GITHUB_TOKEN
   ```

   `deploy` prints the Worker's URL, like `https://feature-showcase-relay.<subdomain>.workers.dev`.
4. **Switch on Slack events.** In the Slack app: Event Subscriptions > Enable Events, and paste the Worker's URL as the Request URL. Slack checks it straight away and should show Verified. Under Subscribe to bot events, add `reaction_added`, then Save Changes, and reinstall the app when Slack asks.
5. **Staging session.** Sign in as the staging bot account with `pnpm auth`. The session lasts about two weeks; rerun this and the `STAGING_AUTH_STATE` secret when runs start reporting a sign-in page.
6. **GitHub secrets and variables** (repo Settings > Secrets and variables > Actions):

   | Name | Kind | Value |
   | --- | --- | --- |
   | `ANTHROPIC_API_KEY` | secret | API key for the Claude Code run |
   | `SLACK_BOT_TOKEN` | secret | The Bot User OAuth Token from step 1 |
   | `STAGING_AUTH_STATE` | secret | The contents of `.auth/staging.json` |
   | `STAGING_URL` | variable | the staging base URL, e.g. `https://staging.example.com` |
   | `CLAUDE_MODEL` | variable, optional | Defaults to `opus` |

   ```bash
   gh secret set STAGING_AUTH_STATE < .auth/staging.json
   ```

7. **GitHub Pages.** After the first successful run creates the `gh-pages` branch: repo Settings > Pages > Deploy from a branch > `gh-pages`, `/ (root)`. Make the site private to the organization if that option is offered.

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
