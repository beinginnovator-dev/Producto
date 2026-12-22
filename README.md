# Gym Stats Tracker

A simple command-line application written in Go for recording and viewing gym workout statistics.

## Features

- Add new workout sessions with date
- Record multiple exercises per workout
- Track sets, reps, and weight (kg or lb) for each exercise
- Optional notes for exercises and workouts
- List all past workouts
- View detailed information for any workout
- Data persisted in `workouts.json`

## Building

Requires Go 1.21 or later.

```bash
go build -o gym-tracker .
```

## Usage

Run the binary:

```bash
./gym-tracker
```

You'll see a menu:

1. Add new workout
2. List workouts
3. View workout details
4. Exit

### Example flow for adding a workout

1. Enter date (or press Enter for today)
2. Enter exercise name (e.g. "Bench Press")
3. Enter sets: reps, weight, unit
4. Press Enter on reps to finish sets for that exercise
5. Add more exercises or press Enter to finish
6. Optional workout notes

## Data

Workouts are stored in `workouts.json` in the current directory. The file is created automatically.

## License

MIT
