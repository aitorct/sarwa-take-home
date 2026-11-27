#!/usr/bin/env bash
# PostToolUse hook: formats the file Claude Code just edited with the workspace's Prettier.
# Prettier skips what .prettierignore lists, such as Markdown, docs and plans, and file types it
# doesn't know. Formatting never blocks an edit, so failures are ignored.
file=$(jq -r '.tool_response.filePath // .tool_input.file_path // empty')
[ -n "$file" ] || exit 0

# Only files inside this repository.
case "$file" in
  "$CLAUDE_PROJECT_DIR"/*) ;;
  *) exit 0 ;;
esac

cd "$CLAUDE_PROJECT_DIR" || exit 0
. .claude/hooks/node-env.sh
pnpm exec prettier --write --ignore-unknown --log-level silent "$file" >/dev/null 2>&1 || true
