# NHL intake and publication workflow

The NHL infrastructure starts with **zero trades**, not demonstration records. The 32 current clubs plus historical franchise groups are in `src/data/nhl/teams.json`. Original transaction labels must be preserved in each record's `teamLabels`; current franchises can have era names. The original Winnipeg Jets / Coyotes and the Atlanta Thrashers / current Winnipeg Jets are different franchises. Utah's 2024 franchise is separate from Arizona. Research uncertain club aliases before admitting them.

## Source and transaction schema

* `source-rows.json`: every uploaded row, exact raw text, original source URL, stable row ID, disposition (new, existing, linked, hold, excluded), canonical trade ID when resolved, reason when held/excluded. Preserve the original upload separately. Count pasted result pages/years and identify gaps before intake.
* `trades.json`: unique stable id and SEO slug; date in YYYY-MM-DD, YYYY-MM or YYYY and datePrecision day/month/year; teams (canonical keys); teamLabels (as originally recorded); assets with type, fromTeam and toTeam, label and linked player ID or draft details; status raw/review/verified/withdrawn. A single multi-team trade has one record. Player-to-be-named settlements are linked to the original trade, not arbitrarily duplicated.
* `players.json`: stable id, slug, name, aliases; disambiguate people with the same name from authoritative records.
* Assets: player/rights, draft-pick, cash, future, conditional, other. Draft pick originalTeam, round, draftYear and overall when supported; resolvedPlayerId is factual lineage, not direct evaluative ownership. Unknown terms remain unknown.
* Verified records need sourced headline, summary, sections (heading and body paragraphs), verdict, sources (direct evidence URLs), a letter grade for every applicable team and a short evidence explanation for true N/A. Use notable and blockbuster only from documented editorial judgment; deadline only when verified. Raw and review records are not rendered as trade pages.
* Add documented historical/non-NHL club identities to the catalog only when a real source calls for them; do not fold an unrelated club into a current franchise.

## Reconciliation

Parse the owner's supplied transaction export, preserving all input rows and exact direction. Prepare a packet with teams (optional historical clubs), players, trades (raw/review), and sourceRows. Run:

    node scripts/nhl/intake-reviewed-batch.mjs path/to/packet.json

Check every row accounted for and duplicate/settlement links. Only after review use --apply (timestamped backup, guarded writes, reread verification). The exact date/team/asset fingerprint deduplicates truly identical transactions independent of direction ordering. Ambiguous near matches must be researched; do not infer a trade from an unresolved row. Never convert genuine evidence holds to invented outcomes. Author and validate the trade pages afterward.

## Preview and launch

NHL_PRIVATE_PREVIEW=1 generates local preview routes and includes NHL in navigation/master search. NHL_PUBLIC_ENABLED defaults off. NHL_INDEX_ENABLED defaults off; even after enabling it, only explicit launch-eligibility paths are indexable. Ads remain disabled. Never set preview in production. Never push or deploy without Dustin's explicit approval.

The homepage, current/historical club archive, player histories, static matchup archives, year archives, search, random, most-traded rankings, on-this-day, deadline, disasters, lopsided and blockbusters all populate automatically from verified records. Grades are filtered for comparison eligibility; draft lineage is displayed distinctly. Source row and integrity gates must pass before release.

Sources: official NHL club guide, records and Utah franchise announcement in franchise-sources.json; official dark logos in public/nhl-logos. Marks are used to identify the subjects of editorial coverage, not an assertion of license or affiliation.
