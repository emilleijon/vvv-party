# Tolvslaget

Nyårsspel: mobiler spelar, TV:n visar, en admin styr. Cloudflare Worker + ett Durable Object (SQLite, ingår i gratisplanen).

- `src/worker.js` spelets tillstånd, rundor och adminkommandon. Allt sparas, så spelet kan pausas och återupptas.
- `src/score.js` poäng och klunkar
- `public/` spelare (`/`), TV (`/tv`), admin (`/admin`)
- `public/seed.bin` är krypterad. Adminnyckeln finns inte i repot.
- `starta.command` kör spelet lokalt på en Mac (dubbelklicka)

Publicera: `npx wrangler deploy` i den här mappen, eller Workers Builds med Root directory `nyar`.
