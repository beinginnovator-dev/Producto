# Gym Tracker (React + Vite)

Modern gym workout tracker built with React.

## Features
- Muscle group categories with predefined exercises
- Custom exercises
- Sets, reps, weight (kg/lb), optional RPE
- Live workout timer
- Automatic volume calculation
- History and basic stats
- Data saved in browser localStorage

## Local development
```bash
npm install
npm run dev
```

## Deploy to Cloudflare Pages / Workers
```bash
npm install
npm run build
npx wrangler pages deploy dist --project-name producto
```

Or connect the GitHub repo to Cloudflare Pages and set:
- Build command: `npm run build`
- Output directory: `dist`
