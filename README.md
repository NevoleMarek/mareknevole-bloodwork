# Bloodwork

A static Next.js dashboard for bloodwork.mareknevole.com. Bun builds HTML, JavaScript and JSON into `out/`. Cloudflare serves those files through Alchemy's `Cloudflare.Website.StaticSite`. There is no request-time database, API server, login or admin page.

## Develop and verify

```sh
bun install --frozen-lockfile
bun run dev
bun run check:full
```

The full check runs formatting, lint, TypeScript, Vitest, the production export and a comparison of the exported health and trend files against the public data. Serve only `out/` for a production preview.

## Update the dashboard

Everything in this repository is intended for public review. Never copy a private backup, source PDF, Apple archive or credentials into the repository. Review every added health value before publishing. Removing a value later does not remove it from Git history.

- Add a dated panel to `data/readings.json` using keys from `data/vocabulary.json`. Include only approved blood measurements. Exclude all urine chemistry and microscopy results, including sediment counts. Check units, ranges and status against the source. Keep original reports outside this repository.
- The dashboard uses the latest result for each biomarker and includes all visible panel dates in its chart. Health windows end on the latest imported day.
- Keep active supplements in `data/supplements.json` and add dated changes to `data/changelog.json` in newest-first order.
- Use the existing public configuration in `data/health.json` as the allowlist. The importer skips other Apple Health types, aggregates locally, adds missing date/metric pairs and reports differing existing values without replacing them. Review conflicts separately. Use `--append-only` to skip backfills through the last date in the dashboard when an export shifts historical dates. This also preserves any partial values on the last import day. The ZIP reader expects the Apple archive layout with a nested export.xml. An extracted export.xml also works.

```sh
bun run import:health ~/Downloads/export.zip
bun run import:health ~/Downloads/export.zip --append-only --apply
git diff -- data/health.json
bun run check:full
```

## Sleep stages, active energy and workouts

Use a complete Apple Health export. Preview with `bun run import:activity ~/Downloads/export.zip`. Run again with `--apply` to replace only `data/activity.json`. Check the first and last dates and row counts before replacing a longer history. The Health section loads this data on demand. Only dates, rounded stage durations, active calories and workout sport and duration are included. Keep the ZIP outside the repository.

Sleep stages are assigned to a wake date using noon-to-noon local days. Period averages include recorded nights or days only. Stage totals can differ from the older total-sleep series, which groups by sample start date. Active energy uses the highest rate across overlapping intervals, excludes intervals without duration and omits the incomplete export day. These estimates can differ from Apple Health's device prioritization. Workouts use the recorded duration and start date. Charts show calendar weeks starting Monday or calendar months, clipped at the selected period boundaries.

## Production

Merging to `main` runs the production checks and deploys `out/` to `bloodwork.mareknevole.com` through the `BloodworkStatic` Alchemy stack and the `bloodwork-static` Worker. The GitHub production environment supplies `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`. Review the deployment plan locally with `bun run plan:production`.

After deployment, verify the homepage, `/health.json` and a biomarker chart. To roll back a static release, revert the affected change through a pull request and let the production workflow redeploy.

## Chart trends

The 1M, 6M and 1Y views use trailing 30-calendar-day averages. ALL uses 60 days. Each window can use earlier observations beyond the visible start. Missing measurements are excluded, with a minimum of three recorded days per window and a full window of history. Arrows compare the last two complete 30-day blocks before the export date. Workout averages use the same trailing window for sessions or minutes, scaled to seven days for weekly bars or 30 days for monthly bars. Days without logged workouts contribute zero.
