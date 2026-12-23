# Gym Coach

A responsive React + TypeScript workout tracker rebuilt from the supplied Gym Coach app.

## Included
- Dashboard with active-session status and weekly activity summary
- Exercise explorer with Cardio, Upper body, Lower body, Core and Mobility categories
- Guided workout session flow with exercise selection, set logging, reps and weight
- Workout history and progress summaries
- Persistent data in browser localStorage, including an in-progress workout
- Responsive mobile-first layout with Home, Train and Progress navigation

## Development
```bash
npm install
npm run dev
```

## Production build
```bash
npm run build
```

The production build is written to `dist/`. The project is configured for Cloudflare Pages/Workers Static Assets.
