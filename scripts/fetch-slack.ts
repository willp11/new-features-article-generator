// Saves a Slack post, its thread replies and its images to slack-inbox/, for unattended runs
// that have no Slack MCP. The feature-showcase skill reads them from there.
// Usage: pnpm fetch-slack <message link>   or   pnpm fetch-slack --channel C0123 --ts 1734400000.123456
// Writes slack-inbox/thread.json, slack-inbox/<n>.<ext>, and, when run in GitHub Actions,
// the outputs permalink and skip (true when the message isn't a top-level post).
import { appendFile, mkdir, rm, writeFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { parseArgs } from "node:util";
import { parseMessageLink, slackApi, slackDownload } from "./slack.ts";

const INBOX = "slack-inbox";

interface SlackFile {
  id: string;
  name: string;
  mimetype: string;
  url_private?: string;
}
interface SlackMessage {
  ts: string;
  thread_ts?: string;
  user?: string;
  text: string;
  files?: SlackFile[];
}

const { values, positionals } = parseArgs({
  options: { channel: { type: "string" }, ts: { type: "string" } },
  allowPositionals: true,
});
const { channel, ts } = positionals[0]
  ? parseMessageLink(positionals[0])
  : { channel: values.channel, ts: values.ts };
if (!channel || !ts) {
  console.error("Usage: pnpm fetch-slack <message link>  |  --channel <id> --ts <ts>");
  process.exit(1);
}

async function setOutput(name: string, value: string) {
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `${name}=${value}\n`);
}

const { messages } = await slackApi<{ messages: SlackMessage[] }>("conversations.replies", {
  channel,
  ts,
  limit: "200",
});
const post = messages[0];
// For a reply, conversations.replies returns the reply alone, carrying its parent's thread_ts.
if (!post || post.ts !== ts || (post.thread_ts && post.thread_ts !== post.ts)) {
  console.log(`${ts} in ${channel} is not a top-level post; skipping.`);
  await setOutput("skip", "true");
  process.exit(0);
}

const { permalink } = await slackApi<{ permalink: string }>("chat.getPermalink", { channel, message_ts: ts });

await rm(INBOX, { recursive: true, force: true });
await mkdir(INBOX, { recursive: true });
const images: string[] = [];
for (const file of post.files ?? []) {
  if (!file.mimetype.startsWith("image/") || !file.url_private) continue;
  const name = `${images.length + 1}${extname(file.name) || ".png"}`;
  await writeFile(join(INBOX, name), await slackDownload(file.url_private));
  images.push(name);
}

const thread = {
  permalink,
  channel,
  ts,
  post: { user: post.user, text: post.text },
  replies: messages.slice(1).map((m) => ({ user: m.user, text: m.text })),
  images,
};
await writeFile(join(INBOX, "thread.json"), JSON.stringify(thread, null, 2) + "\n");
console.log(`Saved ${permalink}: ${thread.replies.length} replies, ${images.length} images, to ${INBOX}/`);
await setOutput("permalink", permalink);
await setOutput("skip", "false");
