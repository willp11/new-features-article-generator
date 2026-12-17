// Worked example of a capture script, run against a local mock app instead of
// staging: pnpm tsx examples/mock-bulk-export/capture.ts
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { startCapture } from "../../capture/snap.ts";

const { page, snap, finish } = await startCapture({ outDir: "out/mock-bulk-export", storageState: false });
await page.goto(pathToFileURL(resolve("examples/mock-bulk-export/app/index.html")).href);
await snap("results", { hint: "Search results for a query" });

const selectAll = page.getByRole("checkbox", { name: "Select all" });
await snap("select-all", { focus: selectAll, action: "click", hint: "Select every result" });
await selectAll.click();

const exportButton = page.getByRole("button", { name: "Export 24 selected" });
await snap("export", { focus: exportButton, action: "click", hint: "Export the selection" });
await exportButton.click();

const download = page.getByRole("button", { name: "Download" });
await snap("download", { focus: download, action: "click", hint: "Pick a format and download" });
await download.click();

await snap("done", { focus: page.getByText("Export ready"), action: "none", hint: "The file is ready" });
await finish();
