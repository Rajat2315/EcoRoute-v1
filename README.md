# SmartAQI Navigator — Prototype (React + Leaflet)

This scaffold implements the MVP prototype demonstrating AQI-aware route evaluation.

## Prerequisites
- Node.js (16+ recommended)
- npm
- An OpenRouteService API key (free tier) — sign up at https://openrouteservice.org/

## Setup
1. Create project folder and paste files as shown.
2. Create `.env` at project root and set `VITE_ORS_API_KEY`.
3. Install dependencies:
   ```bash
   npm install
   ```
4. Run dev server:
   ```bash
   npm run dev
   ```
5. Open the URL printed by Vite (usually http://localhost:5173).

## Notes
- This prototype uses OpenRouteService for routing and OpenAQ (public) for AQI data.
- Nominatim (OpenStreetMap) is used for geocoding via public endpoint — avoid heavy/bulk usage.
- This app places ORS key in client via Vite env var for simplicity of prototyping. For production, proxy server is recommended.