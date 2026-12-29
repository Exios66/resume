#!/bin/sh
# Commits made in Claude Code sessions are authored by the repository owner.
# No session links and no AI credit lines go in commits, pull requests, issues or comments (AGENTS.md).
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
git config user.name "Jack J. Burleson"
git config user.email "exios4@protonmail.com"
