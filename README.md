# Hemsedal Interactive Ski Map

Live interactive map showing currently **open and closed ski lifts (22)** and **ski slopes (47)** in **Hemsedal Skisenter**, powered by live data from [SkiStar Hemsedal](https://www.skistar.com/no/vare-skisteder/hemsedal/vinter-i-hemsedal/var-og-bakker/).

## Features
- **Hybrid Dual-Mode Interactive Map (1-click toggle):**
  - **Geographic Vector Map (Default):** MapLibre GL JS over Kartverket Greyscale Topo, Kartverket Color Topo, Esri Satellite, and optional **3D Mountain Terrain** (AWS Terrarium DEM). Open slopes render in vivid official SkiStar difficulty colors and open lifts in orange; closed lifts and slopes render in dimmed dashed grey (still clickable).
  - **Official Illustrated Piste Map:** Smooth pan/zoom viewer over SkiStar's `2387×1440` piste map with 69 live open/closed pins and automatic separation for overlapping twin-lift pairs (`A1/A2`, `B1/B2`, `M1/M2`).
- **Bidirectional Map ↔ Open/Closed List Sync:** Search by name, lift code, or slope number; filter by `Open only` / `Closed only`, `Lifts` / `Slopes`, difficulty (`Green`, `Blue`, `Red`, `Black`, `Park`), and `Night skiing` (`lit`).
- **Live Ski Context:** Open counters, Topp/Dal weather & wind, snow depth (`Terreng`, `Løype`, `24t`), lift opening hours, live queue badges, expandable daily resort report, and **EN / NO** language toggle.
- **Resilient Backend Proxy:** Express + TypeScript proxy solving SkiStar's missing CORS headers, with a 2-minute TTL cache, OSM geometry patch for Fjellnest carpets (`S`/`T`), and bundled offline fallback snapshot.

## Deploy Free on Render (No Credit Card Required)
1. Go to [Render Blueprints](https://dashboard.render.com/blueprints) and click **New Blueprint Instance**.
2. Connect this GitHub repository — Render automatically detects `render.yaml` (`plan: free`).
3. Click **Apply** to get your live HTTPS URL!

## Run Locally
```bash
pnpm install
pnpm build
pnpm start
```
Then open `http://localhost:3001` in your browser. For hot-reloading development:
```bash
pnpm dev
```
