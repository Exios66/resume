# PR 284 review evidence

Source: b7ad87d4 plus viewport-intersection fix and expanded navigation tests.
Target: Claims Desk MCP PR 6, 872167d8ae3cec8191cd85d2d0cb99f40f6c5158, downloaded build.

Chromium (full bundled browser), simulated 375x900 and 1280x900 viewports, light and dark.
The actual two HTML builds were served through Playwright route interception on their production URL paths. No production files were deployed. The destination transition animations were paused at 140 ms for the PNGs; videos show that paused capture workflow, not natural animation timing. The capture script is included. Font download returned errors for some standalone font files; the destination HTML includes its own embedded resources and rendered as captured.

Regression-before: one failure, six passes. The failure is the below-viewport cover retaining page-cover.
Focused-after: 22 passes (Chromium transition tests and existing motion checks; see log).

Commands, after sourcing .autoresearch-tools/env.sh:
- "$QUARTO" render --quiet
- RUN_BROWSER_TESTS=1 .venv/bin/python -m pytest -q tests/browser/test_browser.py -k 'carry_over or motion_is_off or page_transition or view_transition'
- .venv/bin/python /tmp/resume-pr-investigation/capture284.py

Real devices and production cross-site navigation were not checked. Claims Desk MCP PR 6 is still open; these captures exercise its local build, not its deployed site. Screenshots supplement the browser assertions.
