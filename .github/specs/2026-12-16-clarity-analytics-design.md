# Visitor analytics with Microsoft Clarity — design

Approved by the owner on 2026-12-16 ("Build Clarity setup").

## Why

The owner is about to feature the portfolio on LinkedIn and wants to see who
arrives, where they come from and which pages they actually spend time on.
They are at a pilot, exploratory stage, so the tool must be free.

This reverses one line of `.10x/specs/2026-11-10-portfolio-experience-v2-design.md` (on the `evidence` branch)
("Out of scope: … analytics"): the owner asked for it.

## Goals

- Time spent and scroll depth per page, click heatmaps and session recordings.
- Named events for the résumé PDF download and for clicks to GitHub, LinkedIn
  and email.
- A tagged link for the LinkedIn Featured section so those visits can be told
  apart.

## Non-goals and anti-goals

- No cookie banner and no consent-management platform at this stage.
- Never count local builds, test runs or audits.
- Never slow the first paint or add weight to every page's HTML beyond a
  meta tag and one footer line.

## Approaches considered

| Option | Cost | Time per page | Cookies | Outcome |
|---|---|---|---|---|
| Microsoft Clarity | free, no cap | yes, plus scroll depth, heatmaps, recordings | yes; EEA/UK/CH visitors stay cookieless until a consent signal (enforced since 2025-10-31) | **chosen** |
| Plausible | paid | yes | none | rejected: not free |
| GoatCounter / Cloudflare Web Analytics | free | no | none | rejected: cannot answer "where they spend time" |
| Google Analytics 4 | free | engagement time | yes | rejected: heavy script, needs a banner |

## Design

- `partials/layout/head.html` carries `<meta name="clarity-project" content="…">`.
  An empty value means analytics is off; the site is safe to ship before the
  owner supplies the ID.
- `assets/js/site.js` loads `https://www.clarity.ms/tag/<id>` with Clarity's
  standard queueing stub, only when all hold:
  - the meta value matches `^[a-z0-9]{6,20}$`;
  - `location.hostname` is `exios66.github.io`;
  - the visitor has not set Global Privacy Control or Do Not Track.
- The same script sends `clarity("event", …)` for `resume_pdf_download`,
  `outbound_github`, `outbound_linkedin` and `outbound_email` from one
  delegated click listener. Calls made before the tag loads are queued.
- The footer on every page gains one line: "This site uses Microsoft Clarity,
  which records clicks, scrolling and sessions to show how pages are used and
  may set cookies (Microsoft Privacy Statement). It is off if your browser
  sends Global Privacy Control or Do Not Track." (Revised after review: the
  first wording, "to see which pages are read", understated recordings and
  cookies, which Clarity's terms ask sites to disclose.)
- No consent signal is sent, so Clarity's default consent mode keeps EEA, UK
  and Swiss visits cookieless (recordings may be limited there).
- LinkedIn Featured link:
  `https://exios66.github.io/resume/?utm_source=linkedin&utm_medium=social&utm_campaign=featured`.

## Builder's calls (not discussed with the owner)

- The ID lives in a meta tag, not hard-coded in `site.js`, so tests can swap it
  and the shared script stays cache-stable.
- Honouring Global Privacy Control / Do Not Track.
- Clarity's default masking is kept; the site has no forms.

## Verification

- Lua unit test for the footer line.
- Python test over `docs/`: every page has the meta tag with an empty or valid
  ID, and the footer line.
- Browser tests serving the built site under `https://exios66.github.io/resume/`
  with a test ID: the Clarity tag is requested with that ID; nothing is
  requested on `localhost`, with an empty ID, or with Global Privacy Control
  on; clicking the PDF and outbound links queues the named events.
- Footer screenshots at 375 and 1280 px in both themes.
