# Gym Tracker — Golang on Cloudflare Workers

This project runs the Gym Tracker as a **Go HTTP server on Cloudflare Workers** using [workers-go](https://github.com/syumai/workers-go).

## Features
- Full Go backend (`net/http` handlers)
- Exercise categories + predefined exercises
- Sets, reps, weight, RPE
- History & basic stats
- In-memory storage (resets on cold start — add KV for persistence)

## Deploy to Cloudflare

### Prerequisites
- Node.js + npm
- Go 1.21+
- Cloudflare account

### Steps
```bash
git clone https://github.com/beinginnovator-dev/Producto.git
cd Producto
npm install
npx wrangler login
npx wrangler deploy
```

You will get a URL like `https://gym-tracker.<your-subdomain>.workers.dev`

### Local development
```bash
npx wrangler dev
```

## Notes
- Data is currently **in-memory** (lost when the Worker isolates).  
  For permanent storage, bind a KV namespace and update the handlers.
- The same Go code can also be run locally with a small change (remove the `//go:build js && wasm` line and use `http.ListenAndServe`).
