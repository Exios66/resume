# Security: Mailroom-ML native charts

- No new inputs, network calls or scripts; charts are static SVG built at render time from page tables, escaped by `esc()`.
- Source repo was read-only (public clone); none of its code was executed (values derived by a data-only script).
- No secrets or personal data in the new tables or screenshots.
