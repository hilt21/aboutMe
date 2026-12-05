# Site Insights data contract

Public site: https://hilt21.github.io/aboutMe/

## Root cause and correction

Cloudflare retains unsampled Beacon data for seven days, then aggregates
older events to around 10%. GraphQL can apply adaptive sampling. Requerying
the entire 30-day window previously replaced verified days with lower
confidence sampled estimates; missing query rows were converted to zero.

The website now maintains immutable verified daily history and derives the
public rolling window from that historical data. Only `sampleInterval = 1`
is accepted. Day values originate from exact `hilt21.github.io` and
`/aboutMe/` filters.

## History recovery evidence

These unsampled values were extracted from existing GitHub snapshot commits.
More recent provisional days can be updated when unsampled late beacons arrive.

| UTC date | PV | Visits | Evidence commit SHA |
| --- | ---: | ---: | --- |
| 2026-10-24 | 6 | 5 | 2e5230ae536c2b408282aba10f57aae57d64ced7 |
| 2026-10-25 | 20 | 20 | d660fd426b28c8d20f1519a4d3f9f209eb99566c |
| 2026-10-26 | 55 | 52 | 73dedeff85fc2388e2eea30884311e70c101ac74 |
| 2026-10-27 | 12 | 11 | ff10bfa22609b8efef65b86f94ba30027d81dedd |
| 2026-10-28 | 7 | 3 | 68bb55861f90a838532408fe57c3b34b6a54c270 |
| 2026-10-29 | 2 | 2 | 68bb55861f90a838532408fe57c3b34b6a54c270 |
| 2026-10-30 | 9 | 3 | 68bb55861f90a838532408fe57c3b34b6a54c270 |
| 2026-10-31 | 23 | 13 | 68bb55861f90a838532408fe57c3b34b6a54c270 |
| 2026-11-01 | 10 | 4 | 68bb55861f90a838532408fe57c3b34b6a54c270 |

Read `src/data/site-analytics.json` at each commit to verify the sample interval.
The original October 28 figure was 6/2; the newer unsampled snapshot yielded
7/3 and is retained as the latest known unsampled value.

## Data lifecycle

- Canonical history: `src/data/site-analytics-history.json`.
- Derived rolling view: `src/data/site-analytics.json`.
- RUM query: latest seven complete UTC days, one request per day.
- Last three complete UTC days: `provisional`, may change with new
  unsampled RUM observations.
- Older days: `final`, never overwritten by later Cloudflare estimates.
- No observation: `missing` with null counters; older-than-Beacon days:
  `outside` with null counters.
- Only known days contribute to public totals. Missing days receive a
  visible count and totals become lower bounds, prefixed `≥`. The seven-day
  trend is broken at missing days.
- Stored history survives beyond the rolling 30-day display window.

## Verification and failure modes

Run `npm run check && npm test && npm run build`. Compare canonical and
derived snapshot totals. Re-query recent days, observe sampling metadata,
and ensure repeated runs do not alter finalized dates. The Actions job
must commit **both** JSON files after successful sync.

If Cloudflare GraphQL fails, preserve history, mark snapshot as stale and
fail the report job. Missing secrets also constitute a workflow error.
The site can still deploy the last verified snapshot with an overdue mark.
Confirm successful Pages deployment and browser-rendered footer metrics.

Known boundaries: Visits are Cloudflare RUM visits, not unique persons.
A day may change within the provisional period due to late Beacon events.
Events that arrive after finalization are deliberately not retroactively
added. If a day never yields an unsampled record within the recovery window,
it remains a visible gap. Avoid invented zero counts and all-time claims.

Official mechanism: https://developers.cloudflare.com/web-analytics/faq/

## Empty-day reconciliation (2026-12-04)

The earlier rule marked every omitted RUM group as missing. At low traffic this
creates false gaps, even when no matching events were recorded. On 2026-12-04,
separate exact-path day and six-day range queries omitted 2026-11-30 and
2026-12-02. Host controls were unsampled and nonempty on Nov 28, Nov 29,
Dec 1, Dec 2 and Dec 3 (3 host PV on Dec 2, none on Nov 30). The English
profile path had no matching rows on both dates. Chinese-path query also
returned no rows for this range; scope remains unchanged.

A successful single-day empty response may now be reconciled using a second
exact-path query and same-host grouped daily positive controls, for only the
latest six complete UTC dates. Require all returned control/target groups to
have interval 1 and either same-day host activity or two positive host dates
in the range. If the range contains a trustworthy positive target observation,
prefer it. A completely empty or sampled control, network/GraphQL failure,
oldest retention-boundary day or invalid response cannot establish zero.

Store zero recorded events with `origin: cloudflare-empty`, `sampleInterval: null`,
`emptyEvidence: {from,to,hostDays}`, and the observation timestamp. This records
what Cloudflare returned without inventing an unsampled group. It never
overwrites an existing count. Empty-day records can be corrected by delayed
unsampled observations for six complete days; then freeze. The UI reports
no-event days separately from unresolved gaps. The meaning is no matching
recorded events under the checked queries; a Beacon outage, blocked script,
or unreported visitor cannot be ruled out. No host-control traffic is added
to the profile totals. Genuine missing dates remain gaps and lower bounds.

## Cumulative presentation (2026-12-05)

The footer now uses `cumulative.totals` from canonical recorded history, from
`telemetryStartedAt` through the last complete UTC day. The existing rolling
`period`, `totals`, `coverage` and `daily` fields remain unchanged for consumers.
The seven-day sparkline still uses the last seven entries of `daily`. The
cumulative coverage counts all eligible days, including corroborated zero-event
days, and identifies missing days across the full history. Incomplete cumulative
counts retain a lower-bound prefix. No extra API queries, credentials, history
rewrites or schedules are introduced. The public build manifest exposes the
cumulative period and coverage. Recent provisional values may still be corrected;
cumulative values are recorded counts, not a guarantee of monotonicity or unique people.
