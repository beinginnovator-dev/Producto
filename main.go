//go:build js && wasm

package main

import (
	"encoding/json"
	"html/template"
	"net/http"
	"sync"

	"github.com/syumai/workers-go"
)

type Set struct {
	Reps   int     `json:"reps"`
	Weight float64 `json:"weight"`
	RPE    float64 `json:"rpe,omitempty"`
	Unit   string  `json:"unit"`
}

type Exercise struct {
	Name string `json:"name"`
	Sets []Set  `json:"sets"`
}

type Workout struct {
	ID        int        `json:"id"`
	Name      string     `json:"name,omitempty"`
	Date      string     `json:"date"`
	Duration  int        `json:"duration,omitempty"`
	Volume    int        `json:"volume,omitempty"`
	Exercises []Exercise `json:"exercises"`
}

var (
	mu       sync.Mutex
	workouts []Workout
	nextID   = 1
)

func calcVolume(w *Workout) int {
	total := 0
	for _, ex := range w.Exercises {
		for _, s := range ex.Sets {
			total += s.Reps * int(s.Weight)
		}
	}
	return total
}

func indexHandler(w http.ResponseWriter, r *http.Request) {
	tmpl := template.Must(template.New("index").Parse(htmlTemplate))
	tmpl.Execute(w, nil)
}

func apiWorkoutsHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")
	mu.Lock()
	defer mu.Unlock()

	switch r.Method {
	case "GET":
		json.NewEncoder(w).Encode(workouts)
	case "POST":
		var wo Workout
		if err := json.NewDecoder(r.Body).Decode(&wo); err != nil {
			http.Error(w, err.Error(), 400)
			return
		}
		wo.ID = nextID
		nextID++
		wo.Volume = calcVolume(&wo)
		workouts = append(workouts, wo)
		json.NewEncoder(w).Encode(wo)
	default:
		http.Error(w, "Method not allowed", 405)
	}
}

func main() {
	http.HandleFunc("/", indexHandler)
	http.HandleFunc("/api/workouts", apiWorkoutsHandler)
	workers.Serve(nil)
}

const htmlTemplate = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Gym Tracker (Go on Cloudflare)</title>
<style>
:root { --bg:#0f1419; --card:#1a2332; --accent:#00d4aa; --text:#e7ecf3; --muted:#8b9bb4; }
body { margin:0; font-family:system-ui; background:var(--bg); color:var(--text); }
.header { background:var(--card); padding:16px 20px; display:flex; justify-content:space-between; align-items:center; }
.nav button, .btn { background:#3b82f6; color:white; border:none; padding:10px 16px; border-radius:8px; cursor:pointer; margin:4px; }
.nav button.active { background:var(--accent); color:#0f1419; }
.container { max-width:900px; margin:0 auto; padding:16px; }
.card { background:var(--card); border-radius:12px; padding:16px; margin-bottom:16px; }
.category-tabs button { background:#2a3a4e; color:var(--text); border:none; padding:8px 12px; border-radius:20px; margin:4px; cursor:pointer; }
.category-tabs button.active { background:var(--accent); color:#0f1419; }
.exercise-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(160px,1fr)); gap:8px; margin:12px 0; min-height:100px; }
.exercise-item { background:#243044; padding:10px; border-radius:8px; cursor:pointer; }
.set-row { display:grid; grid-template-columns:40px 1fr 1fr 1fr 80px; gap:8px; margin:6px 0; }
.set-row input, .set-row select { background:#0f1419; color:var(--text); border:1px solid #2a3a4e; padding:8px; border-radius:6px; }
.timer { font-size:1.4rem; font-weight:bold; color:var(--accent); }
@keyframes flash {
  0% { background:#00d4aa; color:#0f1419; }
  100% { background:var(--card); color:var(--text); }
}
.flash { animation: flash 0.6s ease; }
.modal { display:none; position:fixed; inset:0; background:rgba(0,0,0,0.7); z-index:1000; justify-content:center; align-items:flex-start; padding:20px; overflow:auto; }
.modal.open { display:flex; }
.modal-content { background:var(--card); border-radius:12px; padding:20px; width:100%; max-width:700px; margin-top:40px; }
</style>
</head>
<body>
<div class="header">
  <h1>Gym Tracker <small style="color:var(--accent);font-size:0.6em;">Go + CF</small></h1>
  <div class="nav">
    <button onclick="show('log')" id="tlog">Log</button>
    <button onclick="show('history')" id="thist">History</button>
    <button onclick="show('stats')" id="tstats">Stats</button>
  </div>
</div>
<div class="container" id="app"></div>

<div class="modal" id="addModal">
  <div class="modal-content">
    <h3>Add Exercise</h3>
    <div class="category-tabs" id="cats"></div>
    <div class="exercise-grid" id="grid"></div>
    <input id="custom" placeholder="Or type custom name" style="width:100%;padding:10px;background:#0f1419;color:var(--text);border:1px solid #2a3a4e;border-radius:8px;margin:8px 0;">
    <button class="btn" onclick="confirmEx()">Add</button>
    <button class="btn" onclick="closeAdd()">Cancel</button>
  </div>
</div>

<script>
const CATEGORIES = {
  Chest: ["Bench Press (Barbell)","Bench Press (Dumbbell)","Incline Bench Press","Push-Up","Chest Fly"],
  Back: ["Deadlift","Pull-Up","Lat Pulldown","Bent Over Row","Seated Cable Row"],
  Shoulders: ["Overhead Press","Dumbbell Shoulder Press","Lateral Raise","Rear Delt Fly"],
  Biceps: ["Barbell Curl","Dumbbell Curl","Hammer Curl","Preacher Curl"],
  Triceps: ["Tricep Pushdown","Skull Crusher","Dips","Overhead Extension"],
  Legs: ["Squat (Barbell)","Leg Press","Romanian Deadlift","Lunges","Calf Raise","Hip Thrust"],
  Core: ["Plank","Crunches","Leg Raise","Ab Wheel"]
};
let workouts = [];
let current = null;
let startTime = null;
let lastAddedIndex = -1;
let selectedCat = 'Chest';

async function load() {
  try {
    const res = await fetch('/api/workouts');
    workouts = await res.json() || [];
  } catch(e) { workouts = []; }
}
async function saveWorkout(w) {
  const res = await fetch('/api/workouts', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(w)});
  return res.json();
}
function show(tab) {
  document.querySelectorAll('.nav button').forEach(b=>b.classList.remove('active'));
  document.getElementById('t'+tab).classList.add('active');
  if(tab==='log') renderLog();
  else if(tab==='history') renderHistory();
  else renderStats();
}
function renderLog() {
  const app = document.getElementById('app');
  if(!current) {
    app.innerHTML = '<div class="card"><h2>Start Workout</h2>' +
      '<input id="wname" placeholder="Workout name (optional)" style="width:100%;padding:10px;background:#0f1419;color:var(--text);border:1px solid #2a3a4e;border-radius:8px;margin:8px 0;">' +
      '<input type="date" id="wdate" value="' + new Date().toISOString().slice(0,10) + '" style="width:100%;padding:10px;background:#0f1419;color:var(--text);border:1px solid #2a3a4e;border-radius:8px;margin:8px 0;">' +
      '<button class="btn" onclick="startW()">Start Workout</button></div>';
    return;
  }
  const mins = Math.floor((Date.now()-startTime)/60000);
  app.innerHTML = 
    '<div class="card"><div style="display:flex;justify-content:space-between;"><h2>' + (current.name||'Workout') + '</h2><div class="timer">' + mins + 'm</div></div>' +
    '<button class="btn" onclick="openAdd()">+ Add Exercise</button> ' +
    '<button class="btn" style="background:#ef4444" onclick="finishW()">Finish</button></div>' +
    '<div id="exlist"></div>';
  renderEx();
}
function startW() {
  current = {name:document.getElementById('wname').value, date:document.getElementById('wdate').value, exercises:[]};
  startTime = Date.now();
  renderLog();
}
function openAdd() {
  document.getElementById('addModal').classList.add('open');
  buildCats(selectedCat);
  document.getElementById('custom').value = '';
  document.getElementById('custom').focus();
}
function closeAdd() {
  document.getElementById('addModal').classList.remove('open');
}
function buildCats(cat) {
  selectedCat = cat;
  const catsEl = document.getElementById('cats');
  if(!catsEl) return;
  catsEl.innerHTML = Object.keys(CATEGORIES).map(c =>
    '<button class="' + (c===cat?'active':'') + '" onclick="buildCats(\'' + c + '\')">' + c + '</button>'
  ).join('');
  const grid = document.getElementById('grid');
  if(grid) {
    grid.innerHTML = CATEGORIES[cat].map(e =>
      '<div class="exercise-item" onclick="document.getElementById(\'custom\').value=\'' + e.replace(/'/g,"\\'") + '\'">' + e + '</div>'
    ).join('');
  }
}
function confirmEx() {
  const input = document.getElementById('custom');
  const name = input ? input.value.trim() : '';
  if(!name) return alert('Select or type an exercise name');
  current.exercises.push({name, sets:[{reps:'',weight:'',rpe:'',unit:'kg'}]});
  lastAddedIndex = current.exercises.length - 1;
  closeAdd();
  renderEx();
}
function renderEx() {
  const el = document.getElementById('exlist');
  if(!el) return;
  el.innerHTML = current.exercises.map((ex,ei)=> 
    '<div class="card' + (ei===lastAddedIndex?' flash':'') + '"><h3>' + ex.name + 
    ' <button onclick="removeEx(' + ei + ')" style="float:right;background:#ef4444;color:white;border:none;border-radius:4px;padding:2px 8px;">×</button></h3>' +
    ex.sets.map((s,si)=> 
      '<div class="set-row"><span>' + (si+1) + '</span>' +
      '<input type="number" placeholder="Reps" value="' + (s.reps||'') + '" onchange="current.exercises[' + ei + '].sets[' + si + '].reps=this.value">' +
      '<input type="number" step="0.5" placeholder="Weight" value="' + (s.weight||'') + '" onchange="current.exercises[' + ei + '].sets[' + si + '].weight=this.value">' +
      '<input type="number" step="0.5" placeholder="RPE" value="' + (s.rpe||'') + '" onchange="current.exercises[' + ei + '].sets[' + si + '].rpe=this.value">' +
      '<select onchange="current.exercises[' + ei + '].sets[' + si + '].unit=this.value"><option' + (s.unit==='kg'?' selected':'') + '>kg</option><option' + (s.unit==='lb'?' selected':'') + '>lb</option></select></div>'
    ).join('') +
    '<button class="btn" onclick="addSet(' + ei + ')">+ Set</button></div>'
  ).join('');
  if(lastAddedIndex >= 0) setTimeout(() => { lastAddedIndex = -1; }, 700);
}
function removeEx(i) {
  current.exercises.splice(i,1);
  renderEx();
}
function addSet(i) {
  current.exercises[i].sets.push({reps:'',weight:'',rpe:'',unit:'kg'});
  renderEx();
}
async function finishW() {
  if(!current.exercises.length) return alert('Add at least one exercise');
  current.duration = Math.floor((Date.now()-startTime)/1000);
  await saveWorkout(current);
  current = null; startTime = null;
  await load();
  show('history');
}
function renderHistory() {
  const app = document.getElementById('app');
  if(!workouts.length) { app.innerHTML='<div class="card">No workouts yet</div>'; return; }
  app.innerHTML = '<div class="card"><h2>History</h2>' + workouts.slice().reverse().map(w=>
    '<div style="padding:10px 0;border-bottom:1px solid #2a3a4e;cursor:pointer" onclick="view(' + w.id + ')">' +
    '<b>' + (w.name||'Workout') + ' #' + w.id + '</b> — ' + w.date + '<br>' +
    '<small style="color:var(--muted)">' + w.exercises.length + ' ex · ' + Math.floor((w.duration||0)/60) + ' min · Vol: ' + (w.volume||0) + '</small></div>'
  ).join('') + '</div>';
}
function view(id) {
  const w = workouts.find(x=>x.id===id);
  if(!w) return;
  document.getElementById('app').innerHTML = '<div class="card"><button class="btn" onclick="show(\'history\')">Back</button>' +
    '<h2>' + (w.name||'Workout') + ' #' + w.id + '</h2><p>' + w.date + '</p></div>' +
    w.exercises.map(ex=>'<div class="card"><h3>' + ex.name + '</h3>' +
      ex.sets.map((s,i)=>'<div>' + (i+1) + '. ' + s.reps + ' reps @ ' + s.weight + ' ' + s.unit + (s.rpe?' (RPE '+s.rpe+')':'') + '</div>').join('') +
    '</div>').join('');
}
function renderStats() {
  const app = document.getElementById('app');
  if(!workouts.length) { app.innerHTML='<div class="card">No data</div>'; return; }
  const totalV = workouts.reduce((s,w)=>s+(w.volume||0),0);
  app.innerHTML = '<div class="card"><h2>Stats</h2><p>Workouts: ' + workouts.length + '</p><p>Total Volume: ' + totalV + '</p></div>';
}
load().then(()=>show('log'));
</script>
</body>
</html>`
