# Producto — Instant Product Comparator

**React + TypeScript** app: type a product name, pick the exact match from real options, then compare with real alternatives.

Works for food, personal care, electronics, home goods, cars, and more.

## Features

- Type any product name
- Get selectable real product options (via Gemini simulating Google Shopping search)
- Select one and instantly see real alternative products with prices, differences, pros/cons
- Direct Google Shopping & Amazon links
- No demo/fake data — Gemini API key required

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
- Gemini 2.0 Flash for product search options + comparisons

## License

MIT
