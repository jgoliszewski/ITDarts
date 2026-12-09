#!/usr/bin/env bash
# ITDarts on Linux, the twin of start.bat: pulls the latest changes, builds the web app, starts the server and opens the kiosk browser.
# Started at login by ~/.config/autostart/itdarts.desktop (linux/setup.sh), or by hand.
cd "$(dirname "$0")" || exit 1
# Pull is best effort: no network, no git or local changes must not block the start.
export GIT_TERMINAL_PROMPT=0
# One block: bash reads it whole before running it, so a pull that rewrites this file cannot break the run.
{
  # Right after boot Wi-Fi may still be connecting; wait for it a little, then go on without it.
  command -v nm-online >/dev/null && nm-online -q -t 30
  OLD_HEAD=$(git rev-parse HEAD 2>/dev/null)
  git pull --ff-only || echo "Could not pull the latest changes, starting the current version."
  if [ -n "$OLD_HEAD" ] && ! git diff --quiet "$OLD_HEAD" HEAD -- package-lock.json 2>/dev/null; then npm install; fi
  [ -d node_modules ] || npm install
  exec npm run kiosk
}
