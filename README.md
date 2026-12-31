<div align="center">

# Jack J. Burleson

**Machine Learning · Data Science · AI Engineering & Safety**

Hello! I build AI systems from start to finish: multi-agent document pipelines, fine-tuned and calibrated transformers, LLM evaluation, and behavioral prediction models.

[![Portfolio](https://img.shields.io/badge/Portfolio-exios66.github.io-0A66C2?style=flat-square&logo=githubpages&logoColor=white)](https://exios66.github.io/resume/)
[![Résumé](https://img.shields.io/badge/Résumé-PDF-B31B1B?style=flat-square&logo=adobeacrobatreader&logoColor=white)](https://exios66.github.io/resume/assets/Jack_Burleson_Resume.pdf)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-jackjburleson-0A66C2?style=flat-square&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/jackjburleson)
[![Email](https://img.shields.io/badge/Email-Proton-6D4AFF?style=flat-square&logo=protonmail&logoColor=white)](mailto:jackjburleson@proton.me)

Madison, WI · Open to relocation

<p align="center">
  <img src="assets/media/graduation-portrait.jpg" alt="Jack Burleson in a graduation cap and gown in front of the Wisconsin State Capitol at dusk" width="280" />
</p>

**[About me](#about-me)** · **[Start here](#start-here)** · **[Selected work](#selected-work)** · **[Background](#background)** · **[How this repository is built](#how-this-repository-is-built)**

</div>

---

## About me

I hold a Master of Science in Psychology: Data Science in Human Behavior from UW–Madison (December 2026), a psychology degree with a heavy concentration in data science and my formal data science training, after a B.S. in Psychology with a neuroscience concentration at UW–Parkside. Before graduate school I spent five years in high-volume logistics and operations, working on quality assurance, documentation, and process improvement. That is why I care about error rates, reproducibility, and cost as much as accuracy.

I'm interested in AI systems that know when they are unsure: calibrated classifiers, evaluation you can trust, and pipelines that pass hard cases to a stronger model or a person instead of guessing. Outside of that, I like turning physics into interactive software, and I'm curious about how people think and act, which is what my psychology training is about.

![Python](https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white)
![PyTorch](https://img.shields.io/badge/PyTorch-EE4C2C?style=flat-square&logo=pytorch&logoColor=white)
![Hugging Face](https://img.shields.io/badge/Hugging%20Face-FFD21E?style=flat-square&logo=huggingface&logoColor=black)
![LangGraph](https://img.shields.io/badge/LangGraph-1C3C3C?style=flat-square&logo=langchain&logoColor=white)
![Modal](https://img.shields.io/badge/Modal-GPU-7FEE64?style=flat-square)
![OpenRouter](https://img.shields.io/badge/OpenRouter-LLM%20eval-6566F1?style=flat-square)
![Three.js](https://img.shields.io/badge/Three.js-000000?style=flat-square&logo=threedotjs&logoColor=white)

## Start here

Each project has a case study on the [portfolio](https://exios66.github.io/resume/).

1. **[Digital Mailroom](https://exios66.github.io/resume/projects/digital-mailroom.html)** — my capstone with American Family Insurance: five Python packages, including a LangGraph pipeline, for document routing, prompt experiments, scoring, and deployment.
2. **[Mailroom ML](https://exios66.github.io/resume/projects/mailroom-ml.html)** — a calibrated ModernBERT classifier that handles routine documents and knows when to hand off to an LLM.
3. **[Neuron Atlas](https://exios66.github.io/resume/projects/neuron-atlas.html)** — explore and steer all 8,192 neurons of TinyStories-8M in the browser, with random-direction controls and replayable findings.
4. **[Claims Desk MCP](https://exios66.github.io/resume/projects/claims-desk-mcp.html)** — an AI assistant works a fictional insurer's claims desk through role-checked tools, with a person confirming every status change; models scored on 3,060 held-out episodes.
5. **[Loss Ledger](https://exios66.github.io/resume/projects/loss-ledger.html)** — a SQL backtest of a standard insurance reserving method on 332 real books: its nominal 95% intervals caught 76% of outcomes.
6. **[Telematics Risk Model](https://exios66.github.io/resume/projects/telematics-risk.html)** — how far driving data should move a driver's price: driving data and a boosted model lift Gini from 0.28 to 0.74, and a fileable model with driving data captures 61% of that gain (synthetic data).
7. **[AeroGlobe](https://exios66.github.io/resume/projects/aeroglobe.html)** — recorded air traffic on a 3D globe lit by the real Sun, with a motion model that keeps thousands of aircraft moving between reports.

## Selected work

| Project | What it is | Stage |
| --- | --- | --- |
| **[Neuron Atlas](https://exios66.github.io/resume/projects/neuron-atlas.html)** | A live TinyStories neuron explorer with matched random-direction controls and replayable steering findings, plus recorded Qwen studies | Interactive study |
| **[Claims Desk MCP](https://exios66.github.io/resume/projects/claims-desk-mcp.html)** | An MCP server for a fictional insurer's claims desk with role-based tools, person-confirmed status changes and a pre-registered 3,060-episode model comparison | — |
| **[Digital Mailroom](https://exios66.github.io/resume/projects/digital-mailroom.html)** | Five Python packages, including a LangGraph pipeline, for document routing, prompt experiments, scoring, and deployment | Capstone |
| **[Mailroom ML](https://exios66.github.io/resume/projects/mailroom-ml.html)** | A calibrated ModernBERT classifier that handles routine documents and knows when to hand off to an LLM | — |
| **[RVL-CDIP Classifier](https://exios66.github.io/resume/projects/rvl-cdip-classifier.html)** | Zero-shot document classification with vision LLMs: 82.6% on a 1,120-page check slice not used for tuning (overlap with the tuning pages unchecked) against 99.4% on the 160 tuning pages, about $0.0004 a page | — |
| **[Loss Ledger](https://exios66.github.io/resume/projects/loss-ledger.html)** | A reserving backtest in SQL (dbt on DuckDB) on 332 real US insurer books: chain-ladder's nominal 95% intervals caught 76% of what was actually paid nine years later, and 64% where they were narrowest. The same repository prices French motor insurance and shows claim-level SQL on a synthetic ledger | — |
| **[Telematics Risk Model](https://exios66.github.io/resume/projects/telematics-risk.html)** | Usage-based insurance pricing: telematics and gradient boosting lift Gini from 0.28 to 0.74, an explainable GLM with telematics captures 61% of that, and the tiers are credibility-weighted, fairness-tested and monitored | — |
| **[Crypto Signal Research](https://exios66.github.io/resume/projects/crypto-signal-research.html)** | A pre-registered study of 333 million Binance trades: second-scale BTC and ETH returns are predictable out of sample, but the edge never covers a taker's trading cost | — |
| **[AI Build-out Ledger](https://exios66.github.io/resume/projects/ai-build-out-ledger.html)** | An append-only record of 20 AI companies' share prices with an equal-weight index and the Phillips–Shi–Yu bubble test: +769.6% from ChatGPT's launch to 23 December 2026 against +90.4% for the S&P 500, for companies picked with hindsight. The bubble test does not clearly show one. A [live site](https://exios66.github.io/bubble-tracker/) carries the latest close | — |
| **[MapReduce Reloaded](https://exios66.github.io/resume/projects/mapreduce-reloaded.html)** | A from-scratch MapReduce rebuild with a 24-item paper mapping, S3 storage, compression, fault injection and a small-scale VM evaluation | Core complete |
| **[Psychometric Digital Twin](https://exios66.github.io/resume/projects/psychometric-digital-twin.html)** | LLM "digital twin" personas against seven classical models on 241 survey respondents — the personas did not beat simple baselines | — |
| **[Wave Laboratory](https://exios66.github.io/resume/projects/wave-laboratory.html)** | A real-time 3D ocean and ship-motion sandbox that runs in the browser | — |
| **[AeroGlobe](https://exios66.github.io/resume/projects/aeroglobe.html)** | A full day of real air traffic, 54,860 aircraft, on a 3D Earth lit by the Sun as it was at that minute, over plain static files. [Live demo](https://exios66.github.io/aeroglobe/) | WIP |

### More work

Parts of the capstone, a pilot study, smaller projects and work that has no results yet.

| Project | What it is | Stage |
| --- | --- | --- |
| **[Mailroom Corpus EDA](https://exios66.github.io/resume/projects/mailroom-corpus-eda.html)** | The data engineering behind the mailroom dataset: 3,302 documents from public sources, with provenance, label separation and an audit pipeline | — |
| **[Mailroom Reloaded](https://exios66.github.io/resume/projects/mailroom-reloaded.html)** | The mailroom rebuilt as one deployable service, with an audit log of every decision | — |
| **[The Neural Architecture of Truth and Deception](https://exios66.github.io/resume/projects/natd.html)** | A pilot study of nine people and 18 sessions with helpful and deceitful chatbot personas; the physiological, EEG and eye-tracking data are withheld until authenticated | — |
| **[LLM Island](https://exios66.github.io/resume/projects/llm-island.html)** | A sandbox where LLM agents live in a simulated island town, for studying group dynamics; simulator and tests built, no real-model experiment published yet | WIP |
| **[MORNINGSTAR](https://exios66.github.io/resume/projects/llm-personas.html)** | A courtroom of LLM personas that argue, vote, and rule on engineering decisions | — |
| **[Langton's Ant](https://exios66.github.io/resume/projects/langtons-ant.html)** | A browser simulator for Langton's ant and other turmites on an unbounded grid, with an ant-colony mode, live charts and a pinned determinism test | — |
| **[The Mandalay Bay](https://exios66.github.io/resume/projects/degen-llms.html)** | A satirical casino resort simulator, play chips only | — |

## Background

- **Education:** Master of Science (M.S.), Psychology: Data Science in Human Behavior, UW–Madison (Dec 2026): a psychology master's with a heavy data science concentration. B.S. Psychology, UW–Parkside (2020–2025).
- **Now:** building services at UW–Madison Recreation & Wellbeing, and driver and logistics work at Avis Budget Group, both in Madison.
- **Research:** undergraduate researcher in a cognitive neuroscience lab at UW–Parkside (2024–2025), working with EEG and presenting at the 2025 Midwestern Psychological Association conference.
- **Before that:** individual contributor at Meijer Distribution (July 2020 – January 2026), up from Warehouse Associate and Retail Loader.

## How this repository is built

This repository is the [Quarto](https://quarto.org/) source for the site — GitHub Pages serves the rendered pages straight from `docs/`, with no GitHub Actions. See [how it's built](.github/BUILDING.md) for the page map, the render pipeline, and the design system.

### Repository layout

Site pages stay at the paths that become their public URLs. Everything that supports them is grouped by what it does:

```text
.
├── *.qmd                     # home, about, research, résumé, search and 404 pages
├── _quarto.yml               # project settings, filter order and partial includes
├── styles.css                # the single stylesheet
├── assets/                   # public files: fonts, site script, résumé PDF, social image
├── partials/
│   ├── layout/               # head metadata, skip link, theme and print script
│   ├── covers/               # one SVG motif per project
│   └── diagrams/             # inline SVG architecture diagrams
├── projects/                 # index, one case study per project, and report/appendix/figures folders
├── writing/                  # writing index
├── scripts/
│   ├── setup-agent.sh        # one-time environment setup
│   ├── filters/              # Pandoc/Quarto Lua filters
│   ├── build/                # post-render, motif, social-image and PDF generators
│   ├── guestbook/            # the script that keeps the museum guest book, and how to set it up
│   └── hillclimb/            # audit, KPI, screenshot, branch-preview and translation-sweep tooling
├── tests/
│   ├── lua/                  # filter unit tests
│   ├── node/                 # theme, script and built-page icon tests
│   ├── python/               # content, link, claim and render-script tests
│   ├── browser/              # Playwright site suite and the simulated translator
│   └── fixtures/             # small test inputs
├── docs/                     # generated by Quarto; never edit by hand
└── .github/                  # build notes, issue templates and historical specs
```

Local dependencies (`.venv/`, `node_modules/`, `.autoresearch-tools/`, `.quarto/`) are gitignored, and so are `.10x/` (agent wiki, metrics, specs, decisions) and `.autoresearch/` (hill-climb snapshot), which live on the `evidence` branch. Add a case study by following [Adding a project](.github/BUILDING.md#adding-a-project).


### Working on the portfolio

Agents should begin with [AGENTS.md](AGENTS.md) and the [agent wiki](https://github.com/Exios66/resume/blob/evidence/.10x/wiki/index.md), starting with [Now](https://github.com/Exios66/resume/blob/evidence/.10x/wiki/now.md). The wiki lives on the `evidence` branch: `python3 scripts/evidence/notes.py pull` fetches it into the gitignored `.10x/`, and `python3 scripts/wiki/kg.py brief` prints every page in one screen. The [tooling command map](scripts/hillclimb/README.md) covers pinned setup, focused tests, screenshots, review completion and measured polish experiments. The [roadmap](https://github.com/Exios66/resume/issues/117) tracks remaining work; a passing regression suite does not mean the roadmap is complete.

On a new machine, run setup once (on Linux as root, add `SETUP_INSTALL_BROWSER_DEPS=1` for the browser libraries). Cloud sessions on the owner's environment run it automatically, and Claude Code loads the toolchain at session start. Changes reach `main` only as one squash-merged pull request each.

```sh
bash scripts/setup-agent.sh
. .autoresearch-tools/env.sh
scripts/hillclimb/hc.sh doctor
"$QUARTO" render --quiet
bash autoresearch.checks.sh
```

The site includes search with a `/` shortcut, project structured data, page transfer budgets, and a controlled MapReduce status recording. Generated pages live in `docs/`; edit the sources and render them. Browser coverage and remaining work are recorded in the build notes and handoff.
