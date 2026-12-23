import { useEffect, useMemo, useState } from "react";

type Tab = "home" | "train" | "progress";
type Category = "Cardio" | "Upper body" | "Lower body" | "Core" | "Mobility";
type Exercise = { name: string; category: Category; icon: string; kind: "reps" | "time" | "cardio" };
type SetEntry = { id: string; exercise: string; reps: number; weight: number; seconds: number; laps?: number; distanceKm?: number; speed?: number; resistance?: number; loggedAt: number };
type Workout = { id: string; startedAt: number; endedAt: number; sets: SetEntry[] };
type ActiveWorkout = { id: string; startedAt: number; sets: SetEntry[]; selectedExercise: string | null };
type Store = { active: ActiveWorkout | null; workouts: Workout[] };

const KEY = "gym-coach-react-v1";
const categories: Category[] = ["Cardio", "Upper body", "Lower body", "Core", "Mobility"];
const exercises: Exercise[] = [
  { name: "Treadmill", category: "Cardio", icon: "↗", kind: "cardio" },
  { name: "Stationary bike", category: "Cardio", icon: "◉", kind: "cardio" },
  { name: "Rowing machine", category: "Cardio", icon: "⌁", kind: "cardio" },
  { name: "Elliptical", category: "Cardio", icon: "⟳", kind: "cardio" },
  { name: "Stair climber", category: "Cardio", icon: "▥", kind: "cardio" },
  { name: "Bench press", category: "Upper body", icon: "▰", kind: "reps" },
  { name: "Overhead press", category: "Upper body", icon: "↑", kind: "reps" },
  { name: "Barbell row", category: "Upper body", icon: "↔", kind: "reps" },
  { name: "Dumbbell curl", category: "Upper body", icon: "⌁", kind: "reps" },
  { name: "Chest press", category: "Upper body", icon: "▰", kind: "reps" },
  { name: "Lat pulldown", category: "Upper body", icon: "↓", kind: "reps" },
  { name: "Cable fly", category: "Upper body", icon: "⌁", kind: "reps" },
  { name: "Triceps pushdown", category: "Upper body", icon: "↘", kind: "reps" },
  { name: "Pull-up", category: "Upper body", icon: "⌃", kind: "reps" },
  { name: "Push-up", category: "Upper body", icon: "⌄", kind: "reps" },
  { name: "Squat", category: "Lower body", icon: "▤", kind: "reps" },
  { name: "Deadlift", category: "Lower body", icon: "↕", kind: "reps" },
  { name: "Leg press", category: "Lower body", icon: "▰", kind: "reps" },
  { name: "Leg curl", category: "Lower body", icon: "⌁", kind: "reps" },
  { name: "Leg extension", category: "Lower body", icon: "⌁", kind: "reps" },
  { name: "Lunge", category: "Lower body", icon: "↗", kind: "reps" },
  { name: "Plank", category: "Core", icon: "━", kind: "time" },
  { name: "Yoga", category: "Mobility", icon: "✳", kind: "time" },
  { name: "Stretching", category: "Mobility", icon: "⌁", kind: "time" }
];
const emptyStore: Store = { active: null, workouts: [] };

function readStore(): Store {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyStore;
    const parsed = JSON.parse(raw) as Store;
    return { active: parsed.active ?? null, workouts: Array.isArray(parsed.workouts) ? parsed.workouts : [] };
  } catch { return emptyStore; }
}
function duration(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
  return h ? h + ":" + String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0") : m + ":" + String(s).padStart(2, "0");
}
function dateLabel(value: number) {
  return new Date(value).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "short" });
}
function shortDate(value: number) {
  return new Date(value).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}
function weekStart() {
  const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - 6); return d.getTime();
}
function App() {
  const [store, setStore] = useState<Store>(readStore);
  const [tab, setTab] = useState<Tab>("home");
  const [category, setCategory] = useState<Category>("Cardio");
  const [selected, setSelected] = useState<string | null>(() => readStore().active?.selectedExercise ?? null);
  const [reps, setReps] = useState(10);
  const [weight, setWeight] = useState(0);
  const [seconds, setSeconds] = useState(30);
  const [setStartedAt, setSetStartedAt] = useState<number | null>(null);
  const [setElapsed, setSetElapsed] = useState(0);
  const [lapCount, setLapCount] = useState(0);
  const [distanceKm, setDistanceKm] = useState(0);
  const [speed, setSpeed] = useState(0);
  const [resistance, setResistance] = useState(1);
  const [targetSets, setTargetSets] = useState(3);
  const [optionsOpen, setOptionsOpen] = useState(true);
  const [now, setNow] = useState(Date.now());
  const [name, setName] = useState(() => localStorage.getItem("gym-coach-name") || "");
  const [nameEditing, setNameEditing] = useState(false);
  const [nameDraft, setNameDraft] = useState(name);
  const [showAllHistory, setShowAllHistory] = useState(false);

  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(store)); }, [store]);
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(timer); }, []);

  const active = store.active;
  const selectedExercise = exercises.find(e => e.name === selected) ?? null;
  const currentSetSeconds = setStartedAt ? Math.floor((now - setStartedAt) / 1000) : setElapsed;
  const exerciseSetCount = selected ? active?.sets.filter(s => s.exercise === selected).length ?? 0 : 0;
  const weekWorkouts = store.workouts.filter(w => w.endedAt >= weekStart());
  const weekSets = weekWorkouts.reduce((n, w) => n + w.sets.length, 0);
  const weekMinutes = Math.round(weekWorkouts.reduce((n, w) => n + w.endedAt - w.startedAt, 0) / 60000);
  const streak = useMemo(() => {
    let count = 0;
    for (let i = 0; i < 30; i++) {
      const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - i);
      const start = d.getTime(), end = start + 86400000;
      if (store.workouts.some(w => w.startedAt >= start && w.startedAt < end)) count++;
      else if (i > 0) break;
    }
    return count;
  }, [store.workouts]);
  const lastWorkout = store.workouts[0] ?? null;
  const lastExerciseCount = (exercise: string) => store.workouts.reduce((n, w) => n + w.sets.filter(s => s.exercise === exercise).length, 0);

  const recentWorkouts = showAllHistory ? store.workouts : store.workouts.slice(0, 4);
  const totalSets = store.workouts.reduce((n, w) => n + w.sets.length, 0);
  const allTimeMinutes = Math.round(store.workouts.reduce((n, w) => n + Math.max(0, w.endedAt - w.startedAt), 0) / 60000);
  const weekCalories = Math.round(weekWorkouts.reduce((n, w) => n + Math.max(0, w.endedAt - w.startedAt) / 60000 * 5, 0));
  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
  const todayWorkouts = store.workouts.filter(w => w.startedAt >= todayStart.getTime());
  const todayMinutes = Math.round(todayWorkouts.reduce((n, w) => n + w.endedAt - w.startedAt, 0) / 60000);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (6 - i));
    const start = d.getTime(), end = start + 86400000;
    const sessions = store.workouts.filter(w => w.startedAt >= start && w.startedAt < end);
    return { label: d.toLocaleDateString(undefined, { weekday: "short" }), count: sessions.length,
      minutes: Math.round(sessions.reduce((n, w) => n + w.endedAt - w.startedAt, 0) / 60000) };
  });
  const maxDayMinutes = Math.max(1, ...days.map(d => d.minutes));
  const exerciseCounts = store.workouts.flatMap(w => w.sets).reduce<Record<string, number>>((acc, s) => {
    acc[s.exercise] = (acc[s.exercise] || 0) + 1; return acc;
  }, {});
  const favouriteExercises = Object.entries(exerciseCounts).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const categoryCounts = categories.map(c => ({ name: c, count: store.workouts.flatMap(w => w.sets).filter(s => exercises.find(e => e.name === s.exercise)?.category === c).length }))
    .filter(c => c.count > 0).sort((a, b) => b.count - a.count);
  const bestStreak = (() => {
    const dates = new Set(store.workouts.map(w => { const d = new Date(w.startedAt); d.setHours(0,0,0,0); return d.getTime(); }));
    if (!dates.size) return 0;
    const sorted = [...dates].sort((a,b) => a-b); let best = 1, run = 1;
    for (let i=1;i<sorted.length;i++) { run = sorted[i] - sorted[i-1] === 86400000 ? run + 1 : 1; best = Math.max(best, run); }
    return best;
  })();
  const allTimeHours = Math.floor(allTimeMinutes / 60);
  const bestLift = store.workouts.flatMap(w => w.sets).reduce((best, s) => Math.max(best, s.weight || 0), 0);
  const longestWorkout = store.workouts.reduce((best, w) => Math.max(best, w.endedAt - w.startedAt), 0);
  const mostSets = store.workouts.reduce((best, w) => Math.max(best, w.sets.length), 0);
  const nextMilestone = [1, 5, 10, 25, 50, 100].find(n => store.workouts.length < n) ?? 100;



  const startWorkout = () => {
    const fresh: ActiveWorkout = { id: String(Date.now()), startedAt: Date.now(), sets: [], selectedExercise: null };
    setStore(s => ({ ...s, active: fresh }));
    setTab("train");
  };
  const chooseExercise = (exercise: Exercise) => {
    setSelected(exercise.name);
    setReps(10); setWeight(0); setSeconds(exercise.kind === "cardio" ? 600 : 30);
    setSetStartedAt(null); setSetElapsed(0); setLapCount(0); setDistanceKm(0); setSpeed(0); setResistance(1);
    setStore(s => s.active ? ({ ...s, active: { ...s.active, selectedExercise: exercise.name } }) : s);
  };
  const addSet = (timedSeconds?: number) => {
    if (!active || !selectedExercise) return;
    const entry: SetEntry = {
      id: String(Date.now()) + "-" + Math.random().toString(36).slice(2, 7),
      exercise: selectedExercise.name,
      reps: selectedExercise.kind === "reps" ? reps : 0,
      weight: selectedExercise.kind === "reps" ? weight : 0,
      seconds: selectedExercise.kind === "reps" ? 0 : seconds,
      loggedAt: Date.now()
    };
    setStore(s => s.active ? ({ ...s, active: { ...s.active, sets: [...s.active.sets, entry] } }) : s);
  };
  const finishWorkout = () => {
    if (!active) return;
    const completed: Workout = { id: active.id, startedAt: active.startedAt, endedAt: Date.now(), sets: active.sets };
    setStore(s => ({ active: null, workouts: [completed, ...s.workouts] }));
    setSelected(null); setTab("home");
  };
  const cancelWorkout = () => {
    if (!active) return;
    if (window.confirm("Discard this workout session? Its sets will not be saved to history.")) {
      setStore(s => ({ ...s, active: null })); setSelected(null); setTab("home");
    }
  };
  const saveName = () => {
    const clean = nameDraft.trim();
    setName(clean); localStorage.setItem("gym-coach-name", clean); setNameEditing(false);
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" onClick={e => { e.preventDefault(); setTab("home"); }}>
          <span className="brand-mark"><span></span><span></span><span></span></span>
          <span>gym<span className="brand-light">coach</span></span>
        </a>
        <div className="topbar-right">
          {active && <span className="session-pill"><i></i> SESSION LIVE</span>}
          <button className="avatar" aria-label="Profile" onClick={() => { setNameDraft(name); setNameEditing(true); }}>{name ? name.slice(0, 1).toUpperCase() : "G"}</button>
        </div>
      </header>

      <main className="main-content">
        {tab === "home" && (
          <section className="screen dashboard">
            <div className="dash-greeting">
              <div><p className="eyebrow">YOUR FITNESS OVERVIEW</p><h1>{name ? "Hey, " + name + "!" : "Your fitness dashboard"}</h1><p className="subhead">{active ? "Your session is in progress. Keep your momentum going." : "Every session counts. Here's how you're doing."}</p></div>
              <button className="dash-profile" onClick={() => { setNameDraft(name); setNameEditing(true); }} aria-label="Edit profile">{name ? name.slice(0,1).toUpperCase() : "G"}</button>
            </div>
            {nameEditing && <div className="name-editor"><input value={nameDraft} onChange={e => setNameDraft(e.target.value)} placeholder="Your name" /><button className="btn btn-primary" onClick={saveName}>Save name</button><button className="btn btn-quiet" onClick={() => setNameEditing(false)}>Cancel</button></div>}
            <div className="dash-hero">
              <div className="dash-hero-copy"><span className="dash-live"><i></i>{active ? "WORKOUT IN PROGRESS" : "READY FOR YOUR NEXT SESSION"}</span><h2>{active ? "Keep showing up." : "Stronger starts today."}</h2><p>{active ? "Your workout is safely saved on this device." : "Build consistency one workout at a time."}</p><button className="btn btn-primary" onClick={active ? () => setTab("train") : startWorkout}>{active ? "Resume workout" : "Start workout"} <span>↗</span></button></div>
              <div className="dash-hero-visual"><span>✦</span><small>{active ? duration(now-active.startedAt) : "LET'S MOVE"}</small></div>
            </div>
            <div className="dash-section-head"><div><p className="eyebrow">AT A GLANCE</p><h2>Your stats</h2></div><span className="dash-period">LAST 7 DAYS</span></div>
            <div className="dash-metrics">
              <article className="dash-metric metric-blue"><span className="metric-symbol">◷</span><small>TIME TODAY</small><strong>{todayMinutes}<em> min</em></strong><span className="metric-foot">{todayWorkouts.length} sessions</span></article>
              <article className="dash-metric metric-purple"><span className="metric-symbol">▣</span><small>WORKOUTS</small><strong>{weekWorkouts.length}</strong><span className="metric-foot">{store.workouts.length} all time</span></article>
              <article className="dash-metric metric-teal"><span className="metric-symbol">⌁</span><small>TRAINING TIME</small><strong>{weekMinutes}<em> min</em></strong><span className="metric-foot">{allTimeHours}h {allTimeMinutes%60}m total</span></article>
              <article className="dash-metric metric-orange"><span className="metric-symbol">✦</span><small>EST. CALORIES</small><strong>{weekCalories}</strong><span className="metric-foot">Approximate · this week</span></article>
              <article className="dash-metric metric-pink"><span className="metric-symbol">⚡</span><small>SETS COMPLETED</small><strong>{weekSets}</strong><span className="metric-foot">{totalSets} all time</span></article>
              <article className="dash-metric metric-green"><span className="metric-symbol">🔥</span><small>CURRENT STREAK</small><strong>{streak}<em> days</em></strong><span className="metric-foot">Best: {bestStreak} days</span></article>
            </div>
            <div className="dash-panel weekly-panel">
              <div className="dash-section-head"><div><p className="eyebrow">BUILDING CONSISTENCY</p><h2>Weekly activity</h2></div><span className="dash-total">{weekWorkouts.length} workouts</span></div>
              <div className="weekly-chart" role="img" aria-label="Workout minutes for the last seven days">{days.map((d,i)=><div className="chart-day" key={d.label+i}><strong>{d.minutes ? d.minutes+"m" : "—"}</strong><div className="chart-track"><span style={{height:(d.minutes ? Math.max(8,d.minutes/maxDayMinutes*100) : 3)+"%"}} /></div><small>{d.label}</small></div>)}</div>
              <div className="chart-legend"><span><i></i> Training minutes</span><span>{days.reduce((n,d)=>n+d.count,0)} active sessions</span></div>
            </div>
            <div className="dash-two-col">
              <div className="dash-panel"><div className="dash-section-head"><div><p className="eyebrow">YOUR ROUTINE</p><h2>Top exercises</h2></div></div>
                {favouriteExercises.length ? <div className="rank-list">{favouriteExercises.map(([exercise,count],i)=><div className="rank-row" key={exercise}><span className="rank-number">{i+1}</span><div><strong>{exercise}</strong><small>{count} sets logged</small></div><b>{count}</b></div>)}</div> : <div className="dash-empty">Log your first set to see your most-used exercises.</div>}
              </div>
              <div className="dash-panel"><div className="dash-section-head"><div><p className="eyebrow">TRAINING BALANCE</p><h2>Exercise mix</h2></div></div>
                {categoryCounts.length ? <div className="mix-list">{categoryCounts.map(c=><div className="mix-row" key={c.name}><div><strong>{c.name}</strong><small>{c.count} sets</small></div><div className="mix-track"><span style={{width:(c.count/Math.max(1,totalSets)*100)+"%"}} /></div></div>)}</div> : <div className="dash-empty">Your exercise categories will appear here.</div>}
              </div>
            </div>
            <div className="dash-panel records-panel">
              <div className="dash-section-head"><div><p className="eyebrow">YOUR PERSONAL BESTS</p><h2>Records & milestones</h2></div><span className="dash-total">ALL TIME</span></div>
              <div className="records-grid">
                <div><span>HEAVIEST WEIGHT</span><strong>{bestLift ? bestLift+" kg" : "—"}</strong><small>{bestLift ? "Best logged lift" : "Log a weighted set"}</small></div>
                <div><span>LONGEST SESSION</span><strong>{longestWorkout ? duration(longestWorkout) : "—"}</strong><small>Time in one workout</small></div>
                <div><span>MOST SETS</span><strong>{mostSets || "—"}</strong><small>In a single session</small></div>
              </div>
              <div className="milestone-line"><span>🏅 {store.workouts.length >= 1 ? "Workout milestone unlocked" : "Your first workout milestone"}</span><strong>{store.workouts.length} / {nextMilestone} workouts</strong></div>
              <div className="milestone-track"><span style={{width:(store.workouts.length/nextMilestone*100)+"%"}} /></div>
            </div>
            <div className="dash-section-head dash-lower-head"><div><p className="eyebrow">KEEP THE MOMENTUM</p><h2>Recent workouts</h2></div><button className="text-button" onClick={() => setTab("progress")}>View history →</button></div>
            {lastWorkout ? <div className="recent-card"><div className="recent-icon">✳</div><div className="recent-info"><strong>Workout session</strong><span>{dateLabel(lastWorkout.startedAt)} · {lastWorkout.sets.length} sets</span></div><strong className="recent-time">{duration(lastWorkout.endedAt-lastWorkout.startedAt)}</strong></div> : <div className="empty-card"><span>◷</span><strong>Your first session starts here.</strong><p>Completed workouts and training time will appear here.</p></div>}
            <div className="dash-quick-actions"><button className="quick-action" onClick={() => setTab("train")}><span>＋</span><strong>Log a workout</strong><small>Record sets and time</small></button><button className="quick-action" onClick={() => setTab("progress")}><span>▥</span><strong>View progress</strong><small>Explore your history</small></button></div>
          </section>
        )}

        {tab === "train" && (
          <section className="screen">
            <div className="page-title"><p className="eyebrow">TRAINING SESSION</p><h1>{active ? "Build your session." : "Ready to move?"}</h1><p className="subhead">Choose an exercise and record what you do.</p></div>
            {!active ? <div className="empty-card start-empty"><span>✳</span><strong>No active workout</strong><p>Start a session to begin logging exercises.</p><button className="btn btn-primary" onClick={startWorkout}>Start workout <span>↗</span></button></div> : (
              <>
                <div className="session-banner"><div><span className="session-label"><i></i> ACTIVE SESSION</span><strong>{duration(now - active.startedAt)}</strong><small>Started {new Date(active.startedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</small></div><div className="session-count"><strong>{active.sets.length}</strong><span>SETS LOGGED</span></div></div>
                {selectedExercise ? (
                  <>
                  <div className="scoreboard-panel">
                    <button className="back-link" onClick={() => { setSetStartedAt(null); setSelected(null); setStore(s => s.active ? ({ ...s, active: { ...s.active, selectedExercise: null } }) : s); }}>← All exercises</button>
                    <div className="scoreboard-topline"><span className="score-category">{selectedExercise.category.toUpperCase()}</span><span className="athlete-name">👤 {name || "ATHLETE"}</span><span className={setStartedAt ? "exercise-status live" : "exercise-status"}>{setStartedAt ? "● LIVE" : "READY"}</span></div>
                    <div className="scoreboard-title"><span className="score-exercise-icon">{selectedExercise.icon}</span><h2>{selectedExercise.name}</h2><p>{selectedExercise.kind === "cardio" ? "Cardio machine · Live tracking" : selectedExercise.kind === "time" ? "Timed exercise · Hold tracking" : "Strength exercise · Set tracking"}</p><strong>{setStartedAt ? "Set in progress. Keep going!" : "Ready when you are. Start your next set."}</strong></div>
                    <div className="score-live-row">
                      <div><small>SET {Math.min(exerciseSetCount + 1, targetSets)} OF {targetSets}</small><strong className="score-clock">{duration(currentSetSeconds * 1000)}</strong><span>{setStartedAt ? "in progress" : "ready"}</span></div>
                      <div className="score-illustration">{selectedExercise.icon}</div>
                      <div><small>{selectedExercise.kind === "cardio" ? "LAPS" : selectedExercise.kind === "reps" ? "REPS" : "HOLD"}</small><strong>{selectedExercise.kind === "cardio" ? lapCount : selectedExercise.kind === "reps" ? reps : duration(seconds*1000)}</strong><span>{selectedExercise.kind === "cardio" ? "Distance " + distanceKm.toFixed(2) + " km" : selectedExercise.kind === "reps" ? (weight ? weight + " kg" : "Bodyweight") : "Target duration"}</span></div>
                    </div>
                    <div className="score-total-row"><div><small>SETS</small><strong>{exerciseSetCount}/{targetSets}</strong></div><div><small>SET TIME</small><strong>{duration(currentSetSeconds*1000)}</strong></div><div><small>TOTAL TIME</small><strong>{duration(active.sets.filter(s=>s.exercise===selectedExercise.name).reduce((n,s)=>n+s.seconds,0)*1000+currentSetSeconds*1000)}</strong></div></div>
                  </div>
                  <div className="score-actions">
                    <button className="score-start" onClick={() => { if (setStartedAt) { const elapsed=Math.max(1,Math.floor((Date.now()-setStartedAt)/1000)); setSetStartedAt(null); addSet(elapsed); setSetElapsed(0); setLapCount(0); } else { setSetStartedAt(Date.now()); } }}>{setStartedAt ? "✓ Finish & save set" : "▶ Start set " + (exerciseSetCount+1)}</button>
                    {selectedExercise.kind === "cardio" && <button className="score-secondary" onClick={() => setLapCount(v=>v+1)}>＋ Record lap</button>}
                    {selectedExercise.kind === "reps" && <button className="score-secondary" onClick={() => addSet()}>＋ Log set</button>}
                    {selectedExercise.kind === "time" && <button className="score-secondary" onClick={() => setSetElapsed(v=>v+15)}>＋ 15 sec</button>}
                  </div>
                  {selectedExercise.kind === "cardio" && <div className="score-input-grid">
                    <label>Distance (km)<input type="number" min="0" step="0.01" value={distanceKm} onChange={e=>setDistanceKm(Math.max(0,Number(e.target.value)))}/></label>
                    <label>Speed<input type="number" min="0" step="0.1" value={speed} onChange={e=>setSpeed(Math.max(0,Number(e.target.value)))}/></label>
                    <label>Resistance<input type="number" min="1" max="30" value={resistance} onChange={e=>setResistance(Math.max(1,Number(e.target.value)))}/></label>
                    <label>Target set time (min)<input type="number" min="1" value={Math.max(1,Math.round(seconds/60))} onChange={e=>setSeconds(Math.max(1,Number(e.target.value))*60)}/></label>
                  </div>}
                  {selectedExercise.kind === "reps" && <div className="score-input-grid"><label>Reps per set<input type="number" min="1" value={reps} onChange={e=>setReps(Math.max(1,Number(e.target.value)))}/></label><label>Weight (kg)<input type="number" min="0" step="0.5" value={weight} onChange={e=>setWeight(Math.max(0,Number(e.target.value)))}/></label></div>}
                  <div className="score-options-head"><span>OPTIONS</span><button onClick={()=>setOptionsOpen(v=>!v)}>{optionsOpen ? "Hide ▲" : "Show ▼"}</button></div>
                  {optionsOpen && <div className="score-options"><label>Planned sets<div className="stepper"><button onClick={()=>setTargetSets(v=>Math.max(1,v-1))}>−</button><strong>{targetSets}</strong><button onClick={()=>setTargetSets(v=>Math.min(20,v+1))}>＋</button></div></label><p>Completed sets are saved automatically when you finish a timed set. Lap counts, distance, speed and resistance are saved with each cardio set.</p></div>}
                  {active.sets.filter(s => s.exercise === selectedExercise.name).length > 0 && <div className="logged-list"><p className="eyebrow">SET SCORECARD</p>{active.sets.filter(s => s.exercise === selectedExercise.name).map((s, i) => <div className="logged-row" key={s.id}><span>Set {i + 1} · {s.laps ?? 0} laps</span><strong>{s.reps ? s.reps + " reps" + (s.weight ? " · " + s.weight + " kg" : "") : duration(s.seconds * 1000)}{s.distanceKm ? " · "+s.distanceKm+" km" : ""}</strong></div>)}</div>}
                  </>
                ) : (
                  <>
                    <div className="section-heading"><div><p className="eyebrow">EXERCISE LIBRARY</p><h2>Choose an exercise</h2></div></div>
                    <div className="category-tabs">{categories.map(c => <button key={c} className={category === c ? "category-tab active" : "category-tab"} onClick={() => setCategory(c)}>{c}</button>)}</div>
                    <div className="exercise-grid train-grid">{exercises.filter(e => e.category === category).map(e => <button key={e.name} className="exercise-card" onClick={() => chooseExercise(e)}><span className="exercise-icon">{e.icon}</span><span className="exercise-name">{e.name}</span><span className="exercise-meta">{lastExerciseCount(e.name)} sets logged</span><span className="exercise-arrow">＋</span></button>)}</div>
                    {active.sets.length > 0 && <div className="workout-panel"><p className="eyebrow">SESSION SUMMARY</p><h2>{active.sets.length} sets recorded</h2>{active.sets.slice(-5).reverse().map(s => <div className="logged-row" key={s.id}><span>{s.exercise}</span><strong>{s.reps ? s.reps + " reps" : duration(s.seconds * 1000)}</strong></div>)}</div>}
                    <div className="session-actions"><button className="btn btn-primary" onClick={finishWorkout}>Finish workout</button><button className="btn btn-quiet" onClick={cancelWorkout}>Discard session</button></div>
                  </>
                )}
                {selectedExercise && <div className="session-actions"><button className="btn btn-primary" onClick={() => { setSelected(null); setStore(s => s.active ? ({ ...s, active: { ...s.active, selectedExercise: null } }) : s); }}>Choose next exercise</button><button className="btn btn-quiet" onClick={finishWorkout}>Finish workout</button></div>}
              </>
            )}
          </section>
        )}

        {tab === "progress" && (
          <section className="screen">
            <div className="page-title"><p className="eyebrow">YOUR JOURNEY</p><h1>Progress, not perfection.</h1><p className="subhead">Every completed session is part of the story.</p></div>
            <div className="progress-overview"><div><span>ALL-TIME WORKOUTS</span><strong>{store.workouts.length}</strong></div><div><span>TOTAL SETS</span><strong>{store.workouts.reduce((n, w) => n + w.sets.length, 0)}</strong></div><div><span>THIS WEEK</span><strong>{weekWorkouts.length}</strong></div></div>
            <div className="section-heading"><div><p className="eyebrow">SESSION LOG</p><h2>Workout history</h2></div><span className="section-note">{store.workouts.length} total</span></div>
            {recentWorkouts.length ? <div className="history-list">{recentWorkouts.map(w => <article className="history-card" key={w.id}><div className="history-top"><div className="recent-icon">✳</div><div className="recent-info"><strong>Workout session</strong><span>{dateLabel(w.startedAt)}</span></div><strong className="recent-time">{duration(w.endedAt - w.startedAt)}</strong></div><div className="history-bottom"><span>{w.sets.length} sets completed</span><span>{new Set(w.sets.map(s => s.exercise)).size} exercises</span></div><div className="history-exercises">{Array.from(new Set(w.sets.map(s => s.exercise))).slice(0, 5).join(" · ") || "No sets recorded"}</div></article>)}</div> : <div className="empty-card"><span>◷</span><strong>No workouts yet</strong><p>Your session history will show up here after your first workout.</p><button className="btn btn-primary" onClick={startWorkout}>Start first workout</button></div>}
            {store.workouts.length > 4 && <button className="btn btn-outline load-more" onClick={() => setShowAllHistory(v => !v)}>{showAllHistory ? "Show less" : "Show all workouts"}</button>}
          </section>
        )}
      </main>

      <nav className="bottom-nav" aria-label="Main navigation">
        <button className={tab === "home" ? "nav-item active" : "nav-item"} onClick={() => setTab("home")}><span>⌂</span><small>Home</small></button>
        <button className={tab === "train" ? "nav-item active" : "nav-item"} onClick={() => setTab("train")}><span>✳</span><small>Train</small></button>
        <button className={tab === "progress" ? "nav-item active" : "nav-item"} onClick={() => setTab("progress")}><span>▥</span><small>Progress</small></button>
      </nav>
    </div>
  );
}
export default App;