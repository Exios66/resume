#!/bin/sh
# Make the pinned toolchain available to every command in a Claude Code session.
# scripts/setup-agent.sh writes .autoresearch-tools/env.sh (QUARTO and LC_ALL=C). Claude Code runs
# the lines in CLAUDE_ENV_FILE before each command, so this hook registers a guarded source line:
# it loads env.sh whenever the file exists, including after setup is run later in the session.
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
env_file="$PWD/.autoresearch-tools/env.sh"
# Quote the path for the shell, escaping any apostrophe in it ('\'').
quoted="'$(printf '%s' "$env_file" | sed "s/'/'\\\\''/g")'"
registered=no
if [ -n "${CLAUDE_ENV_FILE-}" ] &&
   printf 'if [ -f %s ]; then . %s; fi\n' "$quoted" "$quoted" >> "$CLAUDE_ENV_FILE"; then
  registered=yes
fi
if [ ! -f "$env_file" ]; then
  echo "Toolchain not set up yet: run 'bash scripts/setup-agent.sh' (add SETUP_INSTALL_BROWSER_DEPS=1 on Linux as root)."
  if [ "$registered" = yes ]; then
    echo "Later commands in this session load it automatically once setup has written .autoresearch-tools/env.sh."
  else
    echo "Could not register .autoresearch-tools/env.sh with the session; after setup, source it before rendering or auditing."
  fi
elif [ "$registered" = yes ]; then
  echo "Commands in this session load .autoresearch-tools/env.sh (Quarto, C locale). Run 'scripts/hillclimb/hc.sh doctor' to confirm the tools."
else
  echo "Could not register .autoresearch-tools/env.sh with the session; source it before rendering or auditing."
fi
# The agent notes live on the evidence branch; refresh the working copy in .10x/ (your edits are kept).
if [ -f scripts/evidence/notes.py ]; then
  echo "Agent notes (.10x/, .autoresearch/) and review evidence live on the evidence branch, not on main. .10x/ here is a copy: publish edits with: python3 scripts/evidence/notes.py push -m '<what changed>'. See 'Notes and evidence' in AGENTS.md."
  python3 scripts/evidence/notes.py pull --timeout 40 2>&1 ||
    echo "The agent notes in .10x/ were not refreshed. Run 'python3 scripts/evidence/notes.py pull' before relying on them."
fi
exit 0
