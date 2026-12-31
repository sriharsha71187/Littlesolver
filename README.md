# Figurd

Five new hands-on puzzle games every day for kids aged 7 to 14+, plus over 100 games to play any time.

- **Home (/play)**: today's 5 games, picked at random each day (one per kind of thinking, the same for everyone that day; see `dailyGames` in `src/lib/daily.ts`). Play them in any order.
- **Free play (/play/games)**: every game, any time, or shuffle them back to back.
- **Science labs (/play/science)**: 25 real problems solved by trying things out in a small 3D scene, five levels each, with a short explainer first. Rules in `src/labs/rules.js`, words in `src/labs/info.ts`, scenes in the other `src/labs/*.js` files (three.js, loaded only when a lab opens).
- **My skills (/play/skills)**: points, ranks and badges per kind of game.
- **For grown-ups (/play/parent)**: the week at a glance, levels and a question for dinner.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

## Sol, the hint coach

Sol only gives clues and asks follow-up questions. It never decides whether an answer is right: each game's answer key does that.

- Without an API key, Sol uses the scripted lines in `src/lib/sol.ts`.
- With a key, Sol calls OpenRouter from the server route `src/app/api/sol/route.ts`. The key never reaches the device.

```bash
# .env.local
OPENROUTER_API_KEY=sk-or-...
OPENROUTER_MODEL=anthropic/claude-haiku-5.5   # optional; check the exact model id on openrouter.ai
```

Every model reply is checked before it is shown. If it is too long or gives the answer away (patterns in `FORBIDDEN`), the scripted line is used instead. Requests ask OpenRouter to route only to providers that do not collect prompt data (`provider.data_collection: "deny"`), and they carry no names or identifiers.

## Children's privacy

- No accounts, no ads, no tracking. Progress stays in the browser's local storage on the device.
- Before any launch: verifiable parental consent and a privacy notice under the amended COPPA rule, and a review of what reaches the model provider.

## Credits

3D exhibit objects: Microsoft Fluent Emoji (MIT). Fonts: Overpass and Atkinson Hyperlegible (SIL OFL).
