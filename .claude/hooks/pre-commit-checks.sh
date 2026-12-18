#!/usr/bin/env bash
# Claude Code PreToolUse hook: before a `git commit`, run the docs link check, lint, the type check and the unit tests.
# Exit 2 blocks the commit and shows the output to Claude.
input=$(cat)
command=$(jq -r '.tool_input.command // ""' <<<"$input")
dir=$(jq -r '.cwd // "."' <<<"$input")

git_cmd='(^|[;&|][[:space:]]*)git([[:space:]]+-[Cc][[:space:]]+[^[:space:]]+)*[[:space:]]+'
[[ $command =~ ${git_cmd}commit ]] || exit 0

root=$(git -C "$dir" rev-parse --show-toplevel 2>/dev/null) || exit 0
[[ -f $root/package.json && -d $root/node_modules ]] || exit 0

# Node from nvm when it is there (Node 24, see package.json "engines").
if [[ -s $HOME/.nvm/nvm.sh ]]; then
  # shellcheck disable=SC1091
  . "$HOME/.nvm/nvm.sh" >/dev/null && nvm use 24 >/dev/null 2>&1
fi

cd "$root" || exit 0
for step in docs:check lint typecheck test; do
  if ! output=$(npm run -s "$step" 2>&1); then
    {
      echo "Blocked: \`npm run $step\` failed. Fix it, then commit again."
      echo "$output" | tail -40
    } >&2
    exit 2
  fi
done
