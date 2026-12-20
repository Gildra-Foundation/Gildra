# Retail catalog recovery for 12.1.5.70783

The publication gate for run 212 rejected a missing stat on item 187914 and missing effects on 268552 and 268650. The attached one-off Go patch records the exact transactional change used to resume the validated snapshots in run 214. Keep it outside the normal API and pipeline builds.

The recovery keeps each complete published version, including its source evidence. It requires the reviewed release UUID, both version UUIDs, the missing fact on the candidate and the corresponding fact on the published version. All three rows must match or the transaction rolls back. The candidate snapshots remain available for diagnosis.

Run 214 used a verified same-host backup, a pinned PostgreSQL cluster identity and the refresh-coverage resume point. Standard catalog validation, provenance, publication checks and post-publication refresh still run. Inspect catalog_pipeline_runs, catalog_pipeline_stages and catalog_public_release_state to establish completion. The individual item versions deliberately retain their earlier build.
