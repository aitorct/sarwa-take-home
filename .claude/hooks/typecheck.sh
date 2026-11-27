#!/usr/bin/env bash
# Stop hook: runs `pnpm typecheck` when a turn ends with uncommitted changes in the workspace's
# code, and hands any errors back to Claude Code so it fixes them before finishing. A turn that
# only touched docs, plans or settings skips it.
input=$(cat)
cd "$CLAUDE_PROJECT_DIR" || exit 0

if [ -z "$(git status --porcelain -- apps packages)" ]; then
  exit 0
fi

. .claude/hooks/node-env.sh
output=$(pnpm typecheck 2>&1) && exit 0

errors=$(printf '%s\n' "$output" | grep -E 'error TS' | head -30)
[ -n "$errors" ] || errors=$(printf '%s\n' "$output" | tail -20)

# Block the stop once, so Claude Code fixes the errors. If they remain after that, show them to
# the person instead of looping.
if [ "$(printf '%s' "$input" | jq -r '.stop_hook_active // false')" = "true" ]; then
  jq -n --arg errors "$errors" '{systemMessage: ("pnpm typecheck still fails:\n" + $errors)}'
else
  jq -n --arg errors "$errors" \
    '{decision: "block", reason: ("pnpm typecheck failed. Fix these errors before finishing:\n" + $errors)}'
fi
