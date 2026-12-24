#!/usr/bin/env bash
set -euo pipefail

# Name every missing setting at once, without printing any value.
missing=()
for name in "$@"; do
  value=${!name:-}
  [[ -n "${value//[[:space:]]/}" ]] || missing+=("$name")
done
if (( ${#missing[@]} )); then
  echo "Add these to the mobile-store environment in GitHub: ${missing[*]}" >&2
  exit 1
fi
echo "Every signing value is present."
