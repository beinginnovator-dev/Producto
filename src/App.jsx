import { useState, useEffect } from 'react'

const CATEGORIES = {
  Chest: ["Bench Press (Barbell)", "Bench Press (Dumbbell)", "Incline Bench Press", "Push-Up", "Chest Fly"],
  Back: ["Deadlift", "Pull-Up", "Lat Pulldown", "Bent Over Row", "Seated Cable Row"],
  Shoulders: ["Overhead Press", "Dumbbell Shoulder Press", "Lateral Raise", "Rear Delt Fly"],
  Biceps: ["Barbell Curl", "Dumbbell Curl", "Hammer Curl", "Preacher Curl"],
  Triceps: ["Tricep Pushdown", "Skull Crusher", "Dips", "Overhead Extension"],
  Legs: ["Squat (Barbell)", "Leg Press", "Romanian Deadlift", "Lunges", "Calf Raise", "Hip Thrust"],
  Core: ["Plank", "Crunches", "Leg Raise", "Ab Wheel"]
}

export default function App() {
  const [tab, setTab] = useState('log')
  const [workouts, setWorkouts] = useState([])
  const [current, setCurrent] = useState(null)
  const [startTime, setStartTime] = useState(null)
  const [selectedCat, setSelectedCat] = useState('Chest')
  const [customName, setCustomName] = useState('')
  const [workoutName, setWorkoutName] = useState('')
  const [workoutDate, setWorkoutDate] = useState(new Date().toISOString().slice(0, 10))
  const [viewing, setViewing] = useState(null)

  useEffect(() => {
    const saved = localStorage.getItem('gym-workouts')
    if (saved) setWorkouts(JSON.parse(saved))
  }, [])

  useEffect(() => {
    localStorage.setItem('gym-workouts', JSON.stringify(workouts))
  }, [workouts])

  const startWorkout = () => {
    setCurrent({
      id: Date.now(),
      name: workoutName || 'Workout',
      date: workoutDate,
      exercises: []
    })
    setStartTime(Date.now())
    setWorkoutName('')
  }

  const addExercise = (name) => {
    if (!name.trim() || !current) return
    setCurrent({
      ...current,
      exercises: [...current.exercises, {
        name: name.trim(),
        sets: [{ reps: '', weight: '', rpe: '', unit: 'kg' }]
      }]
    })
    setCustomName('')
  }

  const updateSet = (exIdx, setIdx, field, value) => {
    const newEx = [...current.exercises]
    newEx[exIdx].sets[setIdx][field] = value
    setCurrent({ ...current, exercises: newEx })
  }

  const addSet = (exIdx) => {
    const newEx = [...current.exercises]
    newEx[exIdx].sets.push({ reps: '', weight: '', rpe: '', unit: 'kg' })
    setCurrent({ ...current, exercises: newEx })
  }

  const removeExercise = (exIdx) => {
    const newEx = current.exercises.filter((_, i) => i !== exIdx)
    setCurrent({ ...current, exercises: newEx })
  }

  const finishWorkout = () => {
    if (!current || current.exercises.length === 0) {
      alert('Add at least one exercise')
      return
    }
    const duration = Math.floor((Date.now() - startTime) / 1000)
    let volume = 0
    current.exercises.forEach(ex => {
      ex.sets.forEach(s => {
        volume += (parseInt(s.reps) || 0) * (parseFloat(s.weight) || 0)
      })
    })
    const finished = { ...current, duration, volume: Math.round(volume) }
    setWorkouts([...workouts, finished])
    setCurrent(null)
    setStartTime(null)
    setTab('history')
  }

  const mins = startTime ? Math.floor((Date.now() - startTime) / 60000) : 0

  return (
    <>
      <div className="header">
        <h1>Gym Tracker</h1>
        <div className="nav">
          <button className={tab === 'log' ? 'active' : ''} onClick={() => setTab('log')}>Log</button>
          <button className={tab === 'history' ? 'active' : ''} onClick={() => { setTab('history'); setViewing(null) }}>History</button>
          <button className={tab === 'stats' ? 'active' : ''} onClick={() => setTab('stats')}>Stats</button>
        </div>
      </div>
      <div className="container">
        {tab === 'log' && !current && (
          <div className="card">
            <h2>Start Workout</h2>
            <input
              type="text"
              placeholder="Workout name (optional)"
              value={workoutName}
              onChange={e => setWorkoutName(e.target.value)}
            />
            <input
              type="date"
              value={workoutDate}
              onChange={e => setWorkoutDate(e.target.value)}
            />
            <button className="btn" onClick={startWorkout}>Start Workout</button>
          </div>
        )}

        {tab === 'log' && current && (
          <>
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2>{current.name}</h2>
                <div className="timer">{mins}m</div>
              </div>
              <button className="btn btn-danger" onClick={finishWorkout}>Finish Workout</button>
            </div>

            <div className="card">
              <h3>Add Exercise</h3>
              <div className="category-tabs">
                {Object.keys(CATEGORIES).map(cat => (
                  <button
                    key={cat}
                    className={selectedCat === cat ? 'active' : ''}
                    onClick={() => setSelectedCat(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="exercise-grid">
                {CATEGORIES[selectedCat].map(ex => (
                  <div key={ex} className="exercise-item" onClick={() => addExercise(ex)}>
                    {ex}
                  </div>
                ))}
              </div>
              <input
                type="text"
                placeholder="Or type custom exercise name"
                value={customName}
                onChange={e => setCustomName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addExercise(customName)}
              />
              <button className="btn" onClick={() => addExercise(customName)}>Add Custom</button>
            </div>

            <div id="exlist">
              {current.exercises.map((ex, ei) => (
                <div key={ei} className="card">
                  <h3>
                    {ex.name}
                    <button
                      className="btn btn-danger btn-small"
                      style={{ float: 'right' }}
                      onClick={() => removeExercise(ei)}
                    >
                      ×
                    </button>
                  </h3>
                  {ex.sets.map((s, si) => (
                    <div key={si} className="set-row">
                      <span>{si + 1}</span>
                      <input
                        type="number"
                        placeholder="Reps"
                        value={s.reps}
                        onChange={e => updateSet(ei, si, 'reps', e.target.value)}
                      />
                      <input
                        type="number"
                        step="0.5"
                        placeholder="Weight"
                        value={s.weight}
                        onChange={e => updateSet(ei, si, 'weight', e.target.value)}
                      />
                      <input
                        type="number"
                        step="0.5"
                        placeholder="RPE"
                        value={s.rpe}
                        onChange={e => updateSet(ei, si, 'rpe', e.target.value)}
                      />
                      <select
                        value={s.unit}
                        onChange={e => updateSet(ei, si, 'unit', e.target.value)}
                      >
                        <option>kg</option>
                        <option>lb</option>
                      </select>
                    </div>
                  ))}
                  <button className="btn" onClick={() => addSet(ei)}>+ Set</button>
                </div>
              ))}
            </div>
          </>
        )}

        {tab === 'history' && !viewing && (
          <div className="card">
            <h2>History</h2>
            {workouts.length === 0 && <p>No workouts yet</p>}
            {[...workouts].reverse().map(w => (
              <div key={w.id} className="workout-item" onClick={() => setViewing(w)}>
                <b>{w.name}</b> — {w.date}<br />
                <span className="muted">
                  {w.exercises.length} exercises · {Math.floor((w.duration || 0) / 60)} min · Vol: {w.volume || 0}
                </span>
              </div>
            ))}
          </div>
        )}

        {tab === 'history' && viewing && (
          <div>
            <button className="btn" onClick={() => setViewing(null)}>← Back</button>
            <div className="card">
              <h2>{viewing.name}</h2>
              <p>{viewing.date}</p>
            </div>
            {viewing.exercises.map((ex, i) => (
              <div key={i} className="card">
                <h3>{ex.name}</h3>
                {ex.sets.map((s, si) => (
                  <div key={si}>
                    {si + 1}. {s.reps || '-'} reps @ {s.weight || '-'} {s.unit}
                    {s.rpe ? ` (RPE ${s.rpe})` : ''}
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}

        {tab === 'stats' && (
          <div className="card">
            <h2>Stats</h2>
            {workouts.length === 0 ? (
              <p>No data yet</p>
            ) : (
              <>
                <p>Total Workouts: <b>{workouts.length}</b></p>
                <p>Total Volume: <b>{workouts.reduce((s, w) => s + (w.volume || 0), 0)}</b></p>
              </>
            )}
          </div>
        )}
      </div>
    </>
  )
}
