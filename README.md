# Producto — Instant Product Comparator

Type any product name and see its **content, specifications, price range, and real alternatives** directly in the app.

Pure static HTML (no build, no blank page).

## Features

- Type any product (food, razors, electronics, cars, etc.)
- Product name, brand, category, description
- Specifications / content list
- Approximate price range
- Real alternative products with differences, pros/cons
- Google Shopping & Amazon links

## Setup

1. Enable GitHub Pages: Settings → Pages → **Deploy from a branch** → `main` / `/(root)`
2. Open https://beinginnovator-dev.github.io/Producto/
3. Click **Settings** and paste a free Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey)
4. Search any product

The key is stored only in your browser (localStorage).

## Tech

- Pure HTML + Tailwind CDN
- Gemini 3.8 Flash for structured product data

## License

MIT
