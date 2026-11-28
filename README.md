# ♠ Prefa (Πρέφα)

The Greek trick-taking card game for three, played in your browser against two computer opponents.

**▶ Play: [prefa.vercel.app](https://prefa.vercel.app)**

## Features

- Full game: bidding, talon and discard, defence, kasa/kapikia scoring
- AI opponents at three levels (easy, medium, hard)
- Greek and English interface
- Options: see opponents' cards, play both defenders yourself
- Autosave, score sheet, works on phones

## The game in 30 seconds

32 cards, 3 players, 10 cards each. Bid how many tricks (6–10) you'll take and with which trump. The winner picks up the 2 talon cards, discards 2, and plays against the two defenders. Make your contract to lower your kasa; go down and it rises. Clear your kasa to zero to win. Full details: [documentation/RULES.md](documentation/RULES.md).

## A vibe-coded project, just for fun

This game was built for fun, almost entirely by prompting [Claude](https://claude.com/claude-code) ("vibe coding"). Expect rough edges, and no promises about support or timelines.

## Bugs and feature ideas

[Open an issue](https://github.com/TheJupStam/prefa/issues/new/choose) and pick **Bug report** or **Feature proposal**. Rule differences from how you play are welcome too. Prefa has many house variants.

**Please write issues in English** so Claude can read and work on them. 🙂

## Run locally

```bash
npm install
npm run dev     # http://localhost:5173
npm test
```

React + TypeScript + Vite. The rules engine (`src/engine`) and AI (`src/ai`) are plain TypeScript with tests.

## Credits

Card art: [SVGCards](https://github.com/saulspatz/SVGCards) by saulspatz (public domain).
