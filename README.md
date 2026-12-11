# LittleSolver

A 15-minute daily visit to a hands-on puzzle museum for kids aged 8 to 10.

- **Lobby**: the floor plan is the menu. Galleries open in order.
- **Gallery 1, Guess the jar**: estimate, lock it in, explain how.
- **Gallery 2, Fair shares**: cut 3 pizzas, deal slices to 5 friends, decide what to do with the leftovers.
- **Gallery 3, Lab wing**: World wing (the melting race) or AI wing (spot the sorter's slip, then retrain it).
- **Exit**: passport stamps, a gift-shop souvenir, then the museum closes until tomorrow.
- **/parent**: the weekly visitor log for grown-ups.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

## Sol, the audio-guide coach

Sol only gives clues and asks follow-up questions. It never decides whether an answer is right: each exhibit's answer key does that.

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
