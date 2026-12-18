# Lu Tao · Engineering × AI

A bilingual professional profile with mechanical engineering and railway braking experience, a Project Atlas entry, visible Codex/GitHub practice calendars, and a miniature railway on a sticky rail.

GitHub Pages target: https://hilt21.github.io/aboutMe/

Source of truth: this repository, main branch. The earlier ChatGPT Sites preview is a separate publication and is not updated by this repository.

## Development

Node.js 22 or later. Run `npm ci`, `npm run dev:astro`, `npm run check`, `npm test`, `npm run refresh`, and `npm run build` as needed.

Defaults: `SITE_URL=https://hilt21.github.io`, `PUBLIC_BASE_PATH=/aboutMe/`. Override both for another host. Pages serves dist; no server or database is needed. Enable Settings → Pages → Source: GitHub Actions.

## Data and maintenance

- `src/data/profile.json`: identity, contacts, calendar-year experience baseline and retained project records.
- `src/components/Background.astro`: approved bilingual career and interests.
- `src/data/github.json`: public contribution calendar, refreshed by `scripts/sync-github.mjs`.
- `src/data/projects.json`: retained public repository metadata, refreshed by `scripts/sync-projects.mjs`; project cards are presented independently in [Project Atlas](https://hilt21.github.io/#projects).

The ChatGPT curation task runs on Monday mornings in Asia/Shanghai, reviews public engineering/AI projects and commits verified updates. GitHub Actions refreshes contributions and selected-repository metadata on push/manual dispatch, then validates, builds and deploys. ChatGPT is the only recurring scheduler. Selection and maturity labels require public evidence. Failed collection keeps the last valid snapshot and makes the final report job fail after fallback deployment. Contributions older than ten days are flagged. PR/release activity is neither collected nor displayed.

Descriptions and maturity labels are curated. Stars and pushes do not prove deployment, validation, personal responsibility or business impact. Never publish private repositories, prompts, credentials or company-confidential content.

Project metadata uses bounded retries and retains the full previous snapshot on
final failure. Actions reports collection, build and Pages deployment separately;
see [retry policy and failure records](docs/project-metadata-retries.md).

## Train and assets

From December 10 through January 10 inclusive (Beijing time, UTC+8), both
routes lazy-load the Canvas 2D Christmas Express No. 1225 and show a CSS
Santa hat over the original portrait. The train makes one constant-speed pass,
leaving a red present in the snow beneath the station sign. Once the gift
lands, hovering near it lifts the lid. Clicking or tapping the rail or
activating the button with a keyboard loads the Three.js greeting on demand.
The finished tree stays lit until the next activation sends the star via
the hat back to the present. The gift can be reopened without another train
pass. Escape closes the card immediately. Reduced motion starts with a
delivered gift and shows a still greeting. The card uses a 2D brush if
WebGL 2 is unavailable.
The browser checks the season at load, Beijing midnight and when the tab
returns. No scheduled build is required. The same rail and visibility
rules apply. If the seasonal module, locomotive
image or canvas is unavailable, the existing SVG train is the fallback.

Outside the season, the regular Three.js train retains its ten-second cruise, scroll/pointer acceleration, visibility pausing and reduced-motion support. One train stays mounted while its rail sticks and releases; compact navigation appears below it. SVG is the fallback, including when the WebGL context is lost. Browser QA includes WebGL rendering in the in-app Chromium browser; physical-device rendering and Safari remain untested. See [interaction contract](docs/profile-preview.md), [state contracts and fault-injection checklist](docs/state-contracts.md), and [acceptance evidence](docs/profile-full-page.md).

Font notices are retained in `public/fonts/licenses`. Astro and Three.js retain upstream licenses. The portrait is a user-approved asset and is not offered for reuse. This repository uses its optimized WebP; the original upload is not included.

## Public build provenance

`/aboutMe/site-status.json` is a machine-readable, static build manifest.
It exposes the actual built source commit SHA (when provided by the build runner),
build timestamp, verified snapshot timestamps/status, and Site Insights coverage.
It contains no raw Codex activity, credentials, API responses or error bodies.
`artifact: static-build` does **not** prove Pages deployment; verify Actions
`deploy` and `report` jobs separately. A push refresh may create an additional
data commit; the Pages build embeds `git rev-parse HEAD` **after** that commit.
Local builds without `SITE_SOURCE_SHA` report `sourceCommit: null`.

## Site Insights (Cloudflare)

The quiet bilingual Site Insights component above the footer displays cumulative
recorded Visits and Page Views since telemetry began on 2026-10-24, alongside
the latest seven complete UTC days of Page Views. Cloudflare Web Analytics is the
only telemetry source. No credential is exposed to browsers.

### Daily history and refresh rules

- `src/data/site-analytics-history.json` is the canonical long-term history.
  Initially it was recovered from existing GitHub snapshots with
  `sampleInterval = 1` and evidence commit SHAs.
- `src/data/site-analytics.json` is the derived public rolling view.
  Days before the Beacon began (2026-10-24) are `outside`; unobserved
  days after that point are `missing` unless a separate recent range query corroborates no recorded events.
- Each refresh individually queries the latest seven **complete UTC days**,
  filtered by exact host `hilt21.github.io` and path `/aboutMe/`.
  The last three days may be revised by new unsampled observations.
  Older unsampled records become final and are never overwritten. Corroborated
  empty-day records have null sampling metadata and remain provisional through
  the six-day raw-retention safety window.
- Data with `sampleInterval > 1` is rejected from the verified history,
  even if Cloudflare estimates a nonzero count. Empty API results cannot
  replace existing days. A second exact-path range query with positive unsampled
  host controls can establish a zero **recorded-event** day, not proof of zero
  actual visits. Failed, sampled or uncorroborated responses stay missing.
  The public 7-day trend never bridges a missing day.
- Totals sum available verified records. Missing days are explicitly
  reported, and a `≥` sign marks totals as lower bounds when necessary.
  The cumulative heading states its start date; unknown days are never silently zero.
- The full daily history is retained beyond the 30-day rolling window. The
  snapshot retains its existing rolling fields and adds a `cumulative` summary
  derived from the entire eligible history. The footer uses cumulative coverage
  for lower-bound and no-event annotations; the sparkline remains seven days.
  The build manifest exposes cumulative period and coverage alongside rolling metadata.

The same GitHub Pages workflow refreshes only telemetry daily at 04:20 UTC.
The Monday ChatGPT editorial scheduler remains separate. An Actions
repository secret named `CLOUDFLARE_ANALYTICS_TOKEN` is required, with
minimum Account Analytics read permission. It must never be committed or
exposed through Astro public variables. Failed refreshes retain the verified
history, mark the published snapshot stale, and fail the report job after
fallback deployment. A missing secret is reported as an error.

See [Site Insights data policy](docs/site-insights.md).


## ChatGPT / Codex activity

The Activity section shows Codex first and GitHub second: side by side on desktop, stacked on mobile. Both calendars show the last 183 days; summary metrics retain their original periods. Data details and daily values are available in collapsed disclosures. The Codex panel reads a verified aggregate-only snapshot. On a locally
signed-in Codex machine, Node >=22.18: `npm run sync:activity` or
`npm run watch:activity -- --interval-minutes 360`. Stop the foreground watcher
to end scheduling; it never pushes or deploys. Unknown dates stay unknown.
Usage Analytics is optional, offline and requires explicit import flags.
See [implementation, source limits and verification](docs/chatgpt-activity-adapter.md).
Publish reviewed snapshots through the existing Pages branch/PR workflow only.

Approved daily-sync exception (2026-10-27): the local Mac may publish validated,
changed Codex aggregate snapshots directly to main at 21:00 Asia/Shanghai, with
wake/login catch-up. Credentials remain local; Pages remains the only deployment
pipeline. See [daily sync operations](docs/activity-daily-sync.md).

## SEO and language URLs

English is statically generated at `/aboutMe/`; Chinese at `/aboutMe/zh/`.
The URL controls language; the old localStorage preference is retired. Language
links work without JavaScript and remain on the current preview/production host.
`npm run build` includes `npm run test:seo`, which validates generated HTML,
canonical/hreflang, profile JSON-LD, sitemap, local assets and links.
See [phase-1 evidence, GitHub Pages robots limits, Search Console owner steps and
pending acceptance](docs/seo-phase-1.md). Site Insights retains its exact English
`/aboutMe/` path scope; Chinese-path traffic is not included in that snapshot.
