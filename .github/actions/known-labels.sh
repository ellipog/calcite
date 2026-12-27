#!/usr/bin/env bash
# Fails unless this run knows its pull request's `full-ci` and `windows-ci` labels as they are now
# (CAL-3266).
#
# rig.yml picks a run's jobs by the labels in the event that started it. A pull request opened with
# one sends two events in the same second, `opened` and `labeled`, and the run that comes last
# cancels the other. Where that's the one without the label, it would go green with no test on
# Windows. If GitHub can't say what the labels are, that's no pass either.
#
# Takes PR, its number, and KNOWS_FULL and KNOWS_WINDOWS, whether the event had each label.
set -euo pipefail

labels=""
for wait in 0 5 20; do
  sleep "$wait"
  if labels=$(gh api "repos/$GITHUB_REPOSITORY/pulls/$PR" --jq '.labels | map(.name) | @json') &&
    jq -e 'type == "array"' <<< "$labels" >/dev/null; then
    break
  fi
  labels=""
done
if [ -z "$labels" ]; then
  echo "::error::Couldn't read the labels of pull request $PR from GitHub, so this run may be missing tests they ask for. Re-run the failed jobs."
  exit 1
fi

# A run for `full-ci` has every job `windows-ci` asks for.
missing=$(jq -r --arg full "$KNOWS_FULL" --arg windows "$KNOWS_WINDOWS" '
  if $full == "true" then "none"
  elif index("full-ci") != null then "full-ci"
  elif index("windows-ci") != null and $windows != "true" then "windows-ci"
  else "none" end' <<< "$labels")
if [ "$missing" != "none" ]; then
  echo "::error::The pull request has the label $missing, but this run started without it and leaves out the tests it asks for. Re-run the cancelled run that has the label, or remove the label and add it again. Re-running this one doesn't help."
  exit 1
fi
echo "This run knows the pull request's labels."
