#!/bin/bash
# Publicerar spelet på Cloudflares gratisplan. Kör igen för att lägga upp ändringar; poäng, frågor och bilder ligger kvar.
cd "$(dirname "$0")" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH" WRANGLER_SEND_METRICS=false
ok() { node -e "require('child_process').execFileSync(require('workerd').default,['--version'])" >/dev/null 2>&1; }
ok || npm ci --no-fund --no-audit --fetch-retries=6 --fetch-timeout=600000
ok || { echo "Installationen blev inte klar. Kolla nätet och försök igen."; exit 1; }
if npx wrangler whoami 2>&1 | grep -qi "not authenticated"; then
  echo; echo "  Chrome öppnas nu. Tryck på Allow/Authorize på Cloudflares sida inom två minuter."; echo
  npx wrangler login || { echo "Inloggningen blev inte klar. Starta filen igen."; exit 1; }
fi
OUT=$(mktemp); export WRANGLER_OUTPUT_FILE_PATH="$OUT"
npx wrangler deploy || { echo; echo "  Publiceringen misslyckades. Texten ovanför säger varför."; exit 1; }
URL=$(grep -o 'https://[^"]*workers\.dev' "$OUT" | head -1); rm -f "$OUT"
[ -n "$URL" ] || { echo "Publicerat, men adressen gick inte att läsa ut. Den står ovanför."; exit 0; }
KEY=$(cat adminkey.txt 2>/dev/null); echo "$URL" > adress.txt
echo; echo "  Väntar på att adressen vaknar…"
for i in $(seq 90); do [ "$(curl -s -m 5 -o /dev/null -w '%{http_code}' "$URL/admin")" = 200 ] && break; sleep 2; done
echo; echo "  KLART!  ADMIN (bara för dig):  $URL/admin#$KEY"; echo "  Spelare: QR-koden under Spelare i adminpanelen."; echo
command -v open >/dev/null && open "$URL/admin#$KEY"
