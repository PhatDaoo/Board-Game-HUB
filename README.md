# Classic Web Monopoly (Cờ Tỷ Phú 40 Ô)

Web-based 3D Tabletop Monopoly game built with **React + TypeScript + Vite** and **Node.js + Express + Socket.IO**.

## Features
- **Classic 40-Tile Board**: Full Monopoly rules (buy, open/blind auction, houses & hotels with even-building rule & 32/12 bank supply, mortgage/unmortgage, trading, jail, Chance & Community Chest, debt resolution, bankruptcy).
- **Online Multiplayer + Smart Bot AI + Offline Mode**: Private 6-character rooms, automatic reconnect via `sessionToken`, 15s disconnect Bot takeover, room chat, and realtime SVG emotes.
- **3D Tabletop Experience**: Interactive 3D orbit & pinch/wheel zoom, sculpted 3D figurines, hand-held grab & flick 3D dice rolling freely across the board, overhead dice-result camera, and 3rd-person chase camera.
- **Bilingual VI | EN**: Instant language toggle for UI, 40 tiles, cards, and activity logs.
- **Map Themes & Optional Expansions**: Classic International or Vietnam 40-tile map; toggleable Secret Power Cards, Market Events (every 5 rounds), 10s Blind Auction, and Free Parking Jackpot.

## Quick Start

```bash
npm install
npm run dev
```

- Client: `http://localhost:5173`
- Server: `http://localhost:3001`

## Scripts

- `npm run dev` — Run Socket.IO server and Vite client concurrently
- `npm run test` — Run Vitest unit tests (`20` tests covering engine, Bot AI, and expansions)
- `npm run build` — TypeScript strict check (`tsc --noEmit`) and production Vite build
- `npm start` — Run production server serving `dist/client`
