// Sends a Slack message from the bot. A user ID as the target sends a DM.
// Usage: pnpm notify-slack <user or channel ID> <text>   (text may use Slack mrkdwn)
import { slackApi } from "./slack.ts";

const [to, ...words] = process.argv.slice(2);
const text = words.join(" ");
if (!to || !text) {
  console.error("Usage: pnpm notify-slack <user or channel ID> <text>");
  process.exit(1);
}
await slackApi("chat.postMessage", { channel: to, text, unfurl_links: "false" });
console.log(`Sent to ${to}`);
