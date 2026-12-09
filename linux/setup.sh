#!/usr/bin/env bash
# One-time setup of the laptop by the board on Ubuntu (26.04 LTS, GNOME): Node 24, Chrome, ITDarts with its start at login,
# Autodarts headless board and a screen that never locks. Run it as the kiosk user, not as root: it asks for sudo itself.
#
#   bash <(curl -fsSL https://raw.githubusercontent.com/jgoliszewski/ITDarts/main/linux/setup.sh)
#
# Safe to run again: every step checks first.
set -euo pipefail

REPO_URL="https://github.com/jgoliszewski/ITDarts.git"
APP_DIR="${ITDARTS_DIR:-$HOME/itdarts}"
NODE_MAJOR=24

step() { printf '\n\033[1;33m== %s\033[0m\n' "$*"; }
[ "$(id -u)" -ne 0 ] || { echo "Run this as the kiosk user, not with sudo: it asks for sudo where it needs it."; exit 1; }
sudo -v

step "System updates (also finishes an upgrade the installer left half done)"
sudo dpkg --configure -a
sudo apt-get update
sudo DEBIAN_FRONTEND=noninteractive apt-get -y full-upgrade
sudo DEBIAN_FRONTEND=noninteractive apt-get -y install git curl ca-certificates gpg openssh-server

step "Node.js $NODE_MAJOR"
node_major() { node -v 2>/dev/null | sed -E 's/^v([0-9]+).*/\1/'; }
if [ "$(node_major || echo 0)" -lt "$NODE_MAJOR" ] 2>/dev/null || ! command -v node >/dev/null; then
  candidate=$(apt-cache policy nodejs | sed -nE 's/^ *Candidate: ([0-9]+).*/\1/p')
  if [ -n "$candidate" ] && [ "$candidate" -ge "$NODE_MAJOR" ]; then
    sudo DEBIAN_FRONTEND=noninteractive apt-get -y install nodejs npm
  else
    # Ubuntu's own nodejs is older: NodeSource's repository, the one nodejs.org points to for Debian and Ubuntu.
    sudo install -d -m 0755 /etc/apt/keyrings
    curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key | sudo gpg --dearmor --yes -o /etc/apt/keyrings/nodesource.gpg
    echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_${NODE_MAJOR}.x nodistro main" \
      | sudo tee /etc/apt/sources.list.d/nodesource.list >/dev/null
    sudo apt-get update
    sudo DEBIAN_FRONTEND=noninteractive apt-get -y install nodejs
  fi
fi
node -v

step "Google Chrome (the kiosk browser)"
if ! command -v google-chrome-stable >/dev/null; then
  deb=$(mktemp --suffix=.deb)
  curl -fsSL -o "$deb" https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb
  # The package adds Google's repository, so Chrome updates with the system.
  sudo DEBIAN_FRONTEND=noninteractive apt-get -y install "$deb"
  rm -f "$deb"
fi

step "ITDarts in $APP_DIR"
[ -d "$APP_DIR/.git" ] || git clone "$REPO_URL" "$APP_DIR"
mkdir -p "$APP_DIR/data"
if [ ! -f "$APP_DIR/config.json" ]; then
  # The Board Manager runs on this laptop (Autodarts below), cameras on its USB.
  node -e '
    const fs = require("fs");
    const cfg = JSON.parse(fs.readFileSync(process.argv[1] + "/config.example.json", "utf8"));
    cfg.board = "localhost:3180";
    cfg.browser = "/usr/bin/google-chrome-stable";
    fs.writeFileSync(process.argv[1] + "/config.json", JSON.stringify(cfg, null, 2) + "\n");
  ' "$APP_DIR"
fi
chmod +x "$APP_DIR/start.sh"
(cd "$APP_DIR" && npm install)

step "ITDarts starts at login, and has an entry in the app grid and the dock"
entry() {
  cat <<EOF
[Desktop Entry]
Type=Application
Name=ITDarts
Comment=Office darts: scoreboard and Pilot
Exec=/bin/sh -c 'exec "$APP_DIR/start.sh" > "$APP_DIR/data/start.log" 2>&1'
Icon=$APP_DIR/web/public/itdarts.svg
Terminal=false
Categories=Game;
EOF
}
mkdir -p "$HOME/.local/share/applications" "$HOME/.config/autostart"
entry > "$HOME/.local/share/applications/itdarts.desktop"
entry > "$HOME/.config/autostart/itdarts.desktop"
favs=$(gsettings get org.gnome.shell favorite-apps 2>/dev/null || echo "[]")
case "$favs" in
  *itdarts.desktop*) ;;
  "@as []"|"[]") gsettings set org.gnome.shell favorite-apps "['itdarts.desktop']" || true ;;
  *) gsettings set org.gnome.shell favorite-apps "${favs%]}, 'itdarts.desktop']" || true ;;
esac

step "Screen never blanks, locks or sleeps; no pop-ups over the scoreboard"
gs() { gsettings set "$@" 2>/dev/null || echo "  (skipped: $*)"; }
gs org.gnome.desktop.session idle-delay 0
gs org.gnome.desktop.screensaver lock-enabled false
gs org.gnome.desktop.screensaver ubuntu-lock-on-suspend false
gs org.gnome.settings-daemon.plugins.power sleep-inactive-ac-type nothing
gs org.gnome.settings-daemon.plugins.power sleep-inactive-battery-type nothing
gs org.gnome.settings-daemon.plugins.power idle-dim false
gs org.gnome.desktop.notifications show-banners false
gs com.ubuntu.update-notifier no-show-notifications true

step "Login keyring without a password (automatic login cannot unlock it, so GNOME would ask on every start)"
keyrings="$HOME/.local/share/keyrings"
mkdir -p "$keyrings"
if [ ! -f "$keyrings/login.keyring" ] || [ "$(head -c 12 "$keyrings/login.keyring")" = "GnomeKeyring" ]; then
  # The encrypted one is kept beside it; on a fresh install it holds nothing.
  [ -f "$keyrings/login.keyring" ] && mv "$keyrings/login.keyring" "$keyrings/login.keyring.bak-$(date +%Y%m%d%H%M%S)"
  printf '[keyring]\ndisplay-name=Login\nctime=0\nmtime=0\nlock-on-idle=false\nlock-after=false\n' > "$keyrings/login.keyring"
  chmod 600 "$keyrings/login.keyring"
  printf 'login' > "$keyrings/default"
fi

step "Autodarts headless board (port 3180)"
if [ ! -x "$HOME/.local/bin/autodarts" ]; then
  curl -fsSL https://autodarts.sh/sh/install.sh | bash -s -- --headless
fi
# The board's service is a systemd user unit; linger starts it at boot, before anyone logs in.
loginctl enable-linger "$USER"

step "Done"
cat <<EOF
Left for you, once:
  1. Autodarts: run  ~/.local/bin/autodarts , sign in, pick the three cameras and install
     the service in its Service section (it then starts at boot). Calibrate the cameras.
  2. Restart the laptop: Autodarts starts, ITDarts pulls the latest version and opens full screen.
Log of the last ITDarts start: $APP_DIR/data/start.log
EOF
