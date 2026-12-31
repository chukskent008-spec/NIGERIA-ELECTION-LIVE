# Official sources and safe publishing

The official source registry is populated by migration `0005_official_sources_and_admin_publishing.sql`.

Seeded sources:
- INEC official website: https://www.inecnigeria.org/
- INEC press releases: https://www.inecnigeria.org/press
- INEC 2027 election update hub: https://inecnigeria.org/press/2027-general-elections-update
- INEC voter services portal: https://cvr.inecnigeria.org/

## Publishing rules
- Register and select a source for every public update.
- Record the source URL, observed time and a verification note.
- Use `published` only after a human reviewer has checked the source.
- Label IReV uploads separately from official declarations; an uploaded result form is not itself a final declared result.
- Never invent figures, incidents, turnout or results.
- Citizen submissions remain private; report moderation does not automatically publish them.
- The public website reads only rows with `status = 'published'`.

## Admin publishing permissions
Migration 0005 allows only active users in `public.election_admins` to insert or edit sourced update records. All inserts and edits are written to `public.election_update_audit`. No service-role key is used in the website or mobile app.

## Important limitation
This registers authoritative links and establishes database permissions. It does not scrape INEC or IReV and does not automatically ingest updates. An authorised human editor must still review and publish information until a separately secured ingestion service is built.
