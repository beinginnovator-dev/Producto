package main

import (
	"bufio"
	"encoding/json"
	"fmt"
	"os"
	"strconv"
	"strings"
	"time"
)

type Set struct {
	Reps   int     `json:"reps"`
	Weight float64 `json:"weight"`
	Unit   string  `json:"unit"`
}

type Exercise struct {
	Name  string `json:"name"`
	Sets  []Set  `json:"sets"`
	Notes string `json:"notes,omitempty"`
}

type Workout struct {
	ID        int        `json:"id"`
	Date      time.Time  `json:"date"`
	Exercises []Exercise `json:"exercises"`
	Notes     string     `json:"notes,omitempty"`
}

const dataFile = "workouts.json"

func loadWorkouts() ([]Workout, error) {
	data, err := os.ReadFile(dataFile)
	if err != nil {
		if os.IsNotExist(err) {
			return []Workout{}, nil
		}
		return nil, err
	}
	var workouts []Workout
	if err := json.Unmarshal(data, &workouts); err != nil {
		return nil, err
	}
	return workouts, nil
}

func saveWorkouts(workouts []Workout) error {
	data, err := json.MarshalIndent(workouts, "", "  ")
	if err != nil {
		return err
	}
	return os.WriteFile(dataFile, data, 0644)
}

func nextID(workouts []Workout) int {
	maxID := 0
	for _, w := range workouts {
		if w.ID > maxID {
			maxID = w.ID
		}
	}
	return maxID + 1
}

func readLine(scanner *bufio.Scanner, prompt string) string {
	fmt.Print(prompt)
	scanner.Scan()
	return strings.TrimSpace(scanner.Text())
}

func addWorkout(scanner *bufio.Scanner, workouts *[]Workout) {
	fmt.Println("\n--- Add New Workout ---")

	dateStr := readLine(scanner, "Date (YYYY-MM-DD, empty for today): ")
	var date time.Time
	var err error
	if dateStr == "" {
		date = time.Now().Truncate(24 * time.Hour)
	} else {
		date, err = time.Parse("2006-01-02", dateStr)
		if err != nil {
			fmt.Println("Invalid date format. Using today.")
			date = time.Now().Truncate(24 * time.Hour)
		}
	}

	var exercises []Exercise
	for {
		name := readLine(scanner, "\nExercise name (empty to finish exercises): ")
		if name == "" {
			break
		}

		var sets []Set
		for {
			repsStr := readLine(scanner, "  Reps (empty to finish sets): ")
			if repsStr == "" {
				break
			}
			reps, err := strconv.Atoi(repsStr)
			if err != nil || reps <= 0 {
				fmt.Println("  Invalid reps, skipping set.")
				continue
			}

			weightStr := readLine(scanner, "  Weight: ")
			weight, err := strconv.ParseFloat(weightStr, 64)
			if err != nil || weight < 0 {
				fmt.Println("  Invalid weight, skipping set.")
				continue
			}

			unit := readLine(scanner, "  Unit (kg/lb, default kg): ")
			if unit == "" {
				unit = "kg"
			}

			sets = append(sets, Set{Reps: reps, Weight: weight, Unit: unit})
			fmt.Printf("  Added set: %d reps @ %.1f %s\n", reps, weight, unit)
		}

		notes := readLine(scanner, "  Exercise notes (optional): ")
		exercises = append(exercises, Exercise{Name: name, Sets: sets, Notes: notes})
		fmt.Printf("Added exercise: %s with %d sets\n", name, len(sets))
	}

	notes := readLine(scanner, "\nWorkout notes (optional): ")

	workout := Workout{
		ID:        nextID(*workouts),
		Date:      date,
		Exercises: exercises,
		Notes:     notes,
	}
	*workouts = append(*workouts, workout)
	if err := saveWorkouts(*workouts); err != nil {
		fmt.Println("Error saving:", err)
		return
	}
	fmt.Printf("\nWorkout #%d saved successfully!\n", workout.ID)
}

func listWorkouts(workouts []Workout) {
	fmt.Println("\n--- Workout History ---")
	if len(workouts) == 0 {
		fmt.Println("No workouts recorded yet.")
		return
	}
	for _, w := range workouts {
		fmt.Printf("#%d | %s | %d exercises | %s\n",
			w.ID,
			w.Date.Format("2006-01-02"),
			len(w.Exercises),
			truncate(w.Notes, 40))
	}
}

func truncate(s string, max int) string {
	if len(s) <= max {
		return s
	}
	return s[:max-3] + "..."
}

func showWorkout(scanner *bufio.Scanner, workouts []Workout) {
	if len(workouts) == 0 {
		fmt.Println("No workouts to show.")
		return
	}
	idStr := readLine(scanner, "\nEnter workout ID: ")
	id, err := strconv.Atoi(idStr)
	if err != nil {
		fmt.Println("Invalid ID.")
		return
	}
	for _, w := range workouts {
		if w.ID == id {
			fmt.Printf("\n=== Workout #%d ===\n", w.ID)
			fmt.Printf("Date: %s\n", w.Date.Format("Monday, 2006-01-02"))
			if w.Notes != "" {
				fmt.Printf("Notes: %s\n", w.Notes)
			}
			fmt.Println("\nExercises:")
			for i, ex := range w.Exercises {
				fmt.Printf("\n%d. %s\n", i+1, ex.Name)
				if ex.Notes != "" {
					fmt.Printf("   Notes: %s\n", ex.Notes)
				}
				for j, set := range ex.Sets {
					fmt.Printf("   Set %d: %d reps @ %.1f %s\n", j+1, set.Reps, set.Weight, set.Unit)
				}
			}
			return
		}
	}
	fmt.Println("Workout not found.")
}

func main() {
	workouts, err := loadWorkouts()
	if err != nil {
		fmt.Println("Error loading data:", err)
		os.Exit(1)
	}

	scanner := bufio.NewScanner(os.Stdin)
	fmt.Println("=== Gym Stats Tracker ===")

	for {
		fmt.Println("\n1. Add new workout")
		fmt.Println("2. List workouts")
		fmt.Println("3. View workout details")
		fmt.Println("4. Exit")
		choice := readLine(scanner, "Choose an option: ")

		switch choice {
		case "1":
			addWorkout(scanner, &workouts)
		case "2":
			listWorkouts(workouts)
		case "3":
			showWorkout(scanner, workouts)
		case "4", "q", "quit", "exit":
			fmt.Println("Goodbye! Keep lifting.")
			return
		default:
			fmt.Println("Invalid option.")
		}
	}
}
