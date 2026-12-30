#!/bin/bash
# Startar spelet lokalt på Macen. Mobiler på samma nät kan ansluta. Stäng fönstret för att stoppa.
cd "$(dirname "$0")" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH" WRANGLER_SEND_METRICS=false
# Kontrollerar att själva servern går att köra; npm hoppar tyst över den om nätet bryts mitt i
ok() { node -e "require('child_process').execFileSync(require('workerd').default,['--version'])" >/dev/null 2>&1; }
ok || { echo "Installerar, tar någon minut…"; npm ci --no-fund --no-audit --fetch-retries=6 --fetch-timeout=600000; }
ok || { echo; echo "Nedladdningen blev inte klar. Kolla nätet och starta den här filen igen."; exit 1; }
IF=$(route -n get default 2>/dev/null | awk '/interface:/{print $2}')
IP=$(ipconfig getifaddr "${IF:-en0}" 2>/dev/null || ipconfig getifaddr en0 || echo localhost)
KEY=$(cat adminkey.txt 2>/dev/null)
echo; echo "  ADMIN:   http://$IP:8787/admin#$KEY"; echo "  Spelare: skanna QR-koden under Spelare i adminpanelen (samma wifi)."; echo
( for i in $(seq 60); do curl -s -o /dev/null "http://$IP:8787/" && open "http://$IP:8787/admin#$KEY" && break; sleep 1; done ) &
exec npx wrangler dev --ip 0.0.0.0 --port 8787 --show-interactive-dev-session=false
