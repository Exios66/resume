#!/bin/sh
# Make the pinned toolchain available to every command in a Claude Code session.
# scripts/setup-agent.sh writes .autoresearch-tools/env.sh (QUARTO and LC_ALL=C); this hook
# loads it into the session, so agents need not source it before each render or audit.
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
env_file="$PWD/.autoresearch-tools/env.sh"
if [ -f "$env_file" ]; then
  [ -n "${CLAUDE_ENV_FILE-}" ] && printf '. %s\n' "'$env_file'" >> "$CLAUDE_ENV_FILE"
  echo "Toolchain loaded from .autoresearch-tools/env.sh (Quarto, C locale)."
else
  echo "Toolchain not set up yet: run 'bash scripts/setup-agent.sh' (add SETUP_INSTALL_BROWSER_DEPS=1 on Linux as root), then '. .autoresearch-tools/env.sh'."
fi
exit 0
