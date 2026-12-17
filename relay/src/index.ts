// Cloudflare Worker that receives Slack's reaction_added events and starts the showcase workflow.
// Slack sends events to this Worker's URL (the Request URL in slack/manifest.yml); when an allowed
// person adds the trigger emoji to a post in the watched channel, it sends a repository_dispatch to
// GitHub. The workflow then does the rest, including telling that person how it went.

export interface Env {
  /** Slack app > Basic Information > Signing Secret. */
  SLACK_SIGNING_SECRET: string;
  /** Fine-grained GitHub token for this repository only, with Contents: read and write. */
  GITHUB_TOKEN: string;
  /** owner/name, e.g. NLPatent/new-features-article-generator. */
  GITHUB_REPO: string;
  /** Channel ID of #new-features. */
  CHANNEL_ID: string;
  /** Comma-separated emoji names without colons, e.g. clapper,film-slate. */
  TRIGGER_EMOJI: string;
  /** Comma-separated Slack user IDs allowed to start a run. Empty means anyone in the channel. */
  ALLOWED_USERS?: string;
}

interface ReactionAdded {
  type: "reaction_added";
  user: string;
  reaction: string;
  item: { type: string; channel?: string; ts?: string };
}

type SlackPayload =
  | { type: "url_verification"; challenge: string }
  | { type: "event_callback"; event: ReactionAdded | { type: string } };

interface Context {
  waitUntil(promise: Promise<unknown>): void;
}

const FIVE_MINUTES = 5 * 60;

function list(value: string | undefined): string[] {
  return (value ?? "").split(",").map((v) => v.trim()).filter(Boolean);
}

async function hmacHex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return [...new Uint8Array(signature)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Checks Slack's request signature: https://api.slack.com/authentication/verifying-requests-from-slack */
export async function verifySlack(request: Request, body: string, secret: string, now = Date.now()): Promise<boolean> {
  const timestamp = request.headers.get("x-slack-request-timestamp");
  const signature = request.headers.get("x-slack-signature");
  if (!timestamp || !signature) return false;
  if (Math.abs(now / 1000 - Number(timestamp)) > FIVE_MINUTES) return false;
  const expected = `v0=${await hmacHex(secret, `v0:${timestamp}:${body}`)}`;
  if (expected.length !== signature.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
  return diff === 0;
}

async function startShowcase(env: Env, event: ReactionAdded): Promise<void> {
  const response = await fetch(`https://api.github.com/repos/${env.GITHUB_REPO}/dispatches`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "feature-showcase-relay",
    },
    body: JSON.stringify({
      event_type: "showcase",
      client_payload: { channel: event.item.channel, ts: event.item.ts, user: event.user },
    }),
  });
  if (!response.ok) console.error(`repository_dispatch failed: ${response.status} ${await response.text()}`);
  else console.log(`Started a showcase for ${event.item.channel}/${event.item.ts}, requested by ${event.user}`);
}

export default {
  async fetch(request: Request, env: Env, ctx: Context): Promise<Response> {
    if (request.method !== "POST") return new Response("Not found", { status: 404 });
    const body = await request.text();
    if (!(await verifySlack(request, body, env.SLACK_SIGNING_SECRET))) {
      return new Response("Bad signature", { status: 401 });
    }

    const payload = JSON.parse(body) as SlackPayload;
    if (payload.type === "url_verification") return Response.json({ challenge: payload.challenge });

    // Slack retries when we're slow to answer; the first delivery already started the run.
    if (request.headers.get("x-slack-retry-num")) return new Response("ok");

    if (payload.type === "event_callback" && payload.event.type === "reaction_added") {
      const event = payload.event as ReactionAdded;
      const allowed = list(env.ALLOWED_USERS);
      const ignoredBecause = !list(env.TRIGGER_EMOJI).includes(event.reaction)
        ? "emoji"
        : event.item.type !== "message" || !event.item.ts
          ? "not a message"
          : event.item.channel !== env.CHANNEL_ID
            ? "channel"
            : allowed.length > 0 && !allowed.includes(event.user)
              ? "user not allowed"
              : undefined;
      if (ignoredBecause) {
        console.log(`Ignored :${event.reaction}: from ${event.user} in ${event.item.channel} (${ignoredBecause})`);
      } else {
        ctx.waitUntil(startShowcase(env, event));
      }
    }
    return new Response("ok");
  },
};
