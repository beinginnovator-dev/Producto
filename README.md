# Producto — Instant Product Scanner & Comparator

**React + TypeScript** app that scans any product image or barcode and compares it with real alternatives.

Works for food, personal care, electronics, home goods, cars, and more.

## Features

- Camera scan or image upload
- Barcode / QR scan (real data via Open Food Facts)
- **Real AI comparison** using Google Gemini (free tier) — identifies the product and suggests actual alternative products with realistic prices and differences
- Direct Google Shopping & Amazon links
- No demo/fake data — API key required for image analysis

## Setup & Run

```bash
npm install
npm run dev
```

Get a free Gemini API key at [Google AI Studio](https://aistudio.google.com/apikey) and paste it in the app Settings.

## Deploy to GitHub Pages

1. In repo Settings → Pages → Source: **GitHub Actions**
2. Push to `main` (or run the workflow manually)
3. Live site: https://beinginnovator-dev.github.io/Producto/

The included workflow builds and deploys automatically.

## Tech

- React 18 + TypeScript + Vite
- Tailwind CSS (CDN)
- html5-qrcode for barcodes
- Gemini 2.0 Flash for vision + comparison
- Open Food Facts for barcodes

## License

MIT
