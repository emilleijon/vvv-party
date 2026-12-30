#!/bin/bash
# Startar spelet lokalt på Macen. Mobiler på samma nät kan ansluta. Stäng fönstret för att stoppa.
cd "$(dirname "$0")" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH" WRANGLER_SEND_METRICS=false
[ -d node_modules ] || npm install --no-fund --no-audit || { echo "Installationen misslyckades."; exit 1; }
IF=$(route -n get default 2>/dev/null | awk '/interface:/{print $2}')
IP=$(ipconfig getifaddr "${IF:-en0}" 2>/dev/null || ipconfig getifaddr en0 || echo localhost)
KEY=$(cat adminkey.txt 2>/dev/null)
echo; echo "  ADMIN:   http://$IP:8787/admin#$KEY"; echo "  Spelare: skanna QR-koden under Spelare i adminpanelen (samma wifi)."; echo
( for i in $(seq 60); do curl -s -o /dev/null "http://$IP:8787/" && open "http://$IP:8787/admin#$KEY" && break; sleep 1; done ) &
exec npx wrangler dev --ip 0.0.0.0 --port 8787 --show-interactive-dev-session=false
