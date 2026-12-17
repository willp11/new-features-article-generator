# New features article generator

Turns a #new-features Slack post into a marketing article page with a Remotion demo video. The `feature-showcase` skill in `.claude/skills/` is the pipeline: start there for any run.

- `capture/`: staging sign-in (`pnpm auth`) and the `snap()` capture helper
- `video/`: the Remotion `FeatureDemo` composition; props schema in `video/src/schema.ts`, brand in `video/src/theme.ts`
- `page/template.html`: the article page
- `scripts/`: `pnpm render <slug> [--stills]`, `pnpm page <slug>`
- `examples/mock-bulk-export/`: a full worked run against a local mock app
- `out/<slug>/`: one folder per run (gitignored)

Check types with `pnpm typecheck`.
