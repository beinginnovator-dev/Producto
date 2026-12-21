# Producto — Instant Product Scanner & Comparator

Scan any product image or barcode and instantly compare it with similar products.

Works for **food, personal care, electronics, home goods, cars, and more**.

## Features

- **Camera scan** — Take a photo of any product
- **Image upload** — Upload from gallery
- **Barcode / QR scan** — Instant lookup (food products via Open Food Facts)
- **AI-powered comparison** — Uses Google Gemini (free tier) to identify the product and generate similar alternatives with prices, features, pros/cons
- **Buy links** — Direct Google Shopping & Amazon search links
- **Mobile-first** progressive web app style UI

## Quick Start

1. Enable GitHub Pages for this repo (Settings → Pages → Deploy from branch `main` / root).
2. Open the live app: `https://beinginnovator-dev.github.io/Producto/`
3. (Optional but recommended) Get a free Gemini API key:
   - Go to [Google AI Studio](https://aistudio.google.com/apikey)
   - Create an API key (free tier, no credit card needed for Flash models)
   - Paste it in the app Settings — it is stored only in your browser (localStorage)

Without an API key the app still works in demo/barcode mode.

## Tech

- Pure HTML + CSS + JavaScript (Tailwind CDN)
- Camera via `getUserMedia`
- Barcode via `html5-qrcode`
- Vision analysis via Gemini API
- Product data via Open Food Facts

## License

MIT
