// Opens a real browser on staging so a person can sign in, then saves the
// session for Playwright MCP and the capture scripts. Nobody hands the agent
// a password: it only ever reuses this saved session.
import { mkdir } from "node:fs/promises";
import { createInterface } from "node:readline/promises";
import { chromium } from "playwright";
import { AUTH_STATE, stagingUrl } from "./env.ts";

const browser = await chromium.launch({ headless: false });
const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
const page = await context.newPage();
await page.goto(stagingUrl());

const rl = createInterface({ input: process.stdin, output: process.stdout });
await rl.question("Sign in to staging in the browser window, then press Enter here to save the session. ");
rl.close();

await mkdir(".auth", { recursive: true });
await context.storageState({ path: AUTH_STATE });
await browser.close();
console.log(`Saved the staging session to ${AUTH_STATE}`);
