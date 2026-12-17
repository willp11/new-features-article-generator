// Slack Web API helpers for unattended runs, using a bot token instead of the Slack MCP.
import { existsSync } from "node:fs";

if (existsSync(".env")) process.loadEnvFile(".env");

function token(): string {
  const value = process.env.SLACK_BOT_TOKEN;
  if (!value) throw new Error("SLACK_BOT_TOKEN is not set");
  return value;
}

export async function slackApi<T>(method: string, params: Record<string, string>): Promise<T> {
  const response = await fetch(`https://slack.com/api/${method}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(params),
  });
  const data = (await response.json()) as { ok: boolean; error?: string } & T;
  if (!data.ok) throw new Error(`Slack ${method} failed: ${data.error}`);
  return data;
}

/** Downloads a private Slack file (url_private) with the bot token. */
export async function slackDownload(url: string): Promise<Buffer> {
  const response = await fetch(url, { headers: { Authorization: `Bearer ${token()}` } });
  if (!response.ok) throw new Error(`Downloading ${url} failed: ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

/** Parses a message link like https://x.slack.com/archives/C0123/p1734400000123456[?thread_ts=...]. */
export function parseMessageLink(link: string): { channel: string; ts: string } {
  const match = /\/archives\/([A-Z0-9]+)\/p(\d{10})(\d{6})/.exec(link);
  if (!match) throw new Error(`Not a Slack message link: ${link}`);
  return { channel: match[1], ts: `${match[2]}.${match[3]}` };
}
