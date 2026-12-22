# Gym Tracker (Golang)

A full web application written in **Golang** for recording gym workouts.

## Features
- Exercise categories (Chest, Back, Shoulders, Arms, Legs, Core)
- Predefined common exercises + custom
- Sets, reps, weight, optional RPE
- Workout timer & volume calculation
- History and basic stats
- Data persisted to `workouts.json`

## Run locally

```bash
go run .
# or
go build -o gym-tracker .
./gym-tracker
```

Open http://localhost:8080

## Deploy
This is a standard Go HTTP server. Deploy to Railway, Render, Fly.io, or any platform that supports Go binaries.
Cloudflare Workers does not natively host long-running Go servers; use the platforms above for the Go version.
