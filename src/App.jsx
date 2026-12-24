import React, { useState, useEffect, useRef, useCallback } from "react";

// ============================================================
//  COACH v4: strong core, athletic, mobile, cutting 10kg
//  Built from Saf's saved Instagram training content (Dec 2026).
//  • 5 hard days + 2 light recovery days, every day has a job
//  • Sessions rotate weekly (3 versions each) and ramp in 3 phases
//  • Calorie + protein targets from your numbers, weekly burn, weight trend
//  • Daily habits, 10 physical tests, food ideas from your saves
// ============================================================

const KEY = "coach-v4";
const ACCENT = "#d4ff3f";
const BLUE = "#7d9aff";
const RED = "#f87171";
const GREEN = "#4ade80";
const AMBER = "#fbbf24";
const MONO = "'JetBrains Mono', monospace";
const SANS = "'Space Grotesk', system-ui, sans-serif";

// --- persistence: localStorage-backed ---
const storage = {
  get(key) { try { const v = localStorage.getItem(key); return v == null ? null : JSON.parse(v); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ } },
};

// --- dates: always the phone's local timezone ---
const localDate = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const parseDate = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const daysBetween = (a, b) => Math.round((parseDate(b) - parseDate(a)) / 86400000);
const addMonths = (s, n) => { const d = parseDate(s); d.setMonth(d.getMonth() + n); return localDate(d); };
const weekStartOf = (s) => { const d = parseDate(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return localDate(d); };
const prettyDate = (s) => parseDate(s).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
const fmtTime = (s) => { const m = Math.floor(s / 60), r = s % 60; return m > 0 ? `${m}:${String(r).padStart(2, "0")}` : `${r}s`; };
const fmtN = (x) => Math.round(x).toLocaleString();

// ============================================================
//  EXERCISE LIBRARY: [form cue, image folder (free-exercise-db) or ""]
// ============================================================
const EXDB = "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/";
const EX = {
  // warm-up + mobility
  "Skip rope": ["Light bounce on the balls of the feet, elbows in, turn the rope from the wrists.", "Rope_Jumping"],
  "Cossack shift": ["Wide stance, shift side to side into a deep side lunge, other leg straight, toes up.", ""],
  "Single-leg hip flexor rockback": ["Hands down, one knee forward, rock back and forth to open the front of the hip.", "Kneeling_Hip_Flexor"],
  "World's greatest stretch": ["Lunge, elbow to the instep, then rotate and reach the same arm to the sky.", "Worlds_Greatest_Stretch"],
  "90/90 hip switch with leg extension": ["Sit in 90/90, switch knees side to side, then extend the back leg out long.", ""],
  "90/90 hip reach": ["In 90/90, sit tall and reach forward over the front shin. Keep the chest proud.", ""],
  "Couch stretch": ["Back knee against a wall or bench, squeeze the glute, stay tall. Opens the hip flexor.", "Intermediate_Hip_Flexor_and_Quad_Stretch"],
  "90/90 hip rotations": ["Rotate both knees side to side without using your hands. Slow and controlled.", ""],
  "Hip CARs": ["On all fours or standing, draw the biggest slow circle you can with the knee. Rest of the body still.", ""],
  "Squat-to-stand": ["Hold your toes, sink into a deep squat, then straighten the legs keeping hold. Repeat.", ""],
  "Knee-to-wall ankle rocks": ["Foot a few inches from a wall, drive the knee to the wall, heel down.", ""],
  "Figure 4": ["Lying, ankle over the opposite knee, pull the leg in. Then lift and lower with control.", ""],
  "Hurdler stretch": ["One leg straight, the other folded back. Fold forward over the straight leg, flat back.", ""],
  "Deep squat knee taps": ["In a deep squat, shift and tap one knee toward the floor, then the other. Heels down.", ""],
  "Inchworm": ["Fold, walk the hands out to a plank, walk the feet in. Keep the legs as straight as you can.", "Inchworm"],
  // plyometrics
  "Pogo hops": ["Small, fast bounces off the balls of the feet, stiff ankles, minimal knee bend.", ""],
  "Squat jump": ["Quarter squat, jump tall, land soft and quiet, hold the landing 2 seconds.", "Freehand_Jump_Squat"],
  "Box jump": ["Swing the arms, jump up, land soft in a quarter squat. Always step down.", "Front_Box_Jump"],
  "Broad jump": ["Load the hips, swing the arms, jump forward as far as you can, stick it.", "Standing_Long_Jump"],
  "Explosive plate hops": ["Fast hops over a plate, two feet, quick off the ground. Stay tall.", "Hurdle_Hops"],
  "Seated box jump": ["Sit on a box, feet planted, explode up and forward onto the next box or the floor, stick it.", ""],
  "Split squat jumps": ["From a lunge, jump and switch legs in the air, land soft. Stay tall.", "Split_Jump"],
  "Lateral line hops": ["Two-footed hops side to side over a line. Quick and light.", "Lateral_Cone_Hops"],
  "Tuck jumps": ["Jump straight up, knees to chest, land quiet, go again.", "Knee_Tuck_Jump"],
  "Repeated broad jumps": ["Three broad jumps back to back. Land, rebound, go.", "Standing_Long_Jump"],
  "Step-up jumps": ["Foot on a box, drive up hard and jump off the top foot, land on the box, step down.", "Step-up_with_Knee_Raise"],
  "Skater bounds": ["Leap sideways off one leg, land on the other and hold 1 second.", "Lateral_Bound"],
  "Lateral split squat jumps": ["Side-on lunge, jump and switch sides, land soft and balanced.", "Split_Jump"],
  "Single-leg hops": ["Hop forward on one leg, land soft on the same leg, knee over the toes.", "Single-Leg_Hop_Progression"],
  "Side-to-side box shuffle": ["One foot on a low box, shuffle across it side to side, fast feet.", "Side_to_Side_Box_Shuffle"],
  "Bulgarian split squat jumps": ["Rear foot on a bench, drop into the split squat and jump up off the front leg.", "Split_Jump"],
  "Hurdle hops": ["Two-footed hops over low hurdles. As little time on the ground as possible.", "Hurdle_Hops"],
  "Explosive press-ups": ["Lower under control, push so hard the hands leave the floor. Land soft.", "Plyo_Push-up"],
  "Med-ball chest pass": ["Chest pass the ball hard into a wall, catch, repeat. Fast hands.", "Medicine_Ball_Chest_Pass"],
  "Med-ball overhead slam": ["Reach tall, slam the ball into the floor with everything. Hinge, pick up, repeat.", "Overhead_Slam"],
  "Med-ball scoop toss": ["Side-on, scoop from the hip and throw hard into the wall. Power from the hips.", "Medicine_Ball_Scoop_Throw"],
  "Med-ball rotational throw": ["Side-on to a wall, turn from the hips and throw. Catch and repeat.", "Medicine_Ball_Scoop_Throw"],
  // strength
  "Goblet squat": ["Bell tight to the chest, elbows inside the knees, sit deep, chest tall.", "Goblet_Squat"],
  "Single-leg RDL": ["Flat back, hinge at the hip, free leg reaches back. Feel the hamstring.", "Stiff-Legged_Barbell_Deadlift"],
  "Bulgarian split squat": ["Rear foot up, drop straight down, torso tall, drive through the front heel.", "One_Leg_Barbell_Squat"],
  "KB sumo deadlift": ["Wide stance, bell between the feet, flat back, drive the floor away.", ""],
  "Reverse lunge and press": ["Step back into a lunge, press the bell overhead at the bottom, stand up.", "Dumbbell_Rear_Lunge"],
  "Cossack squat": ["Wide stance, sit deep into one leg, other leg straight with toes up.", ""],
  "Explosive box squat": ["Goblet hold, sit back onto a box, pause, then drive up as fast as you can.", "Goblet_Squat"],
  "Step-up with knee drive": ["Step up onto a box and drive the other knee high. Control the step down.", "Step-up_with_Knee_Raise"],
  "Copenhagen plank": ["Side plank with the top leg on a bench. Lift the hips and hold. Builds adductors.", "Side_Bridge"],
  "Pull-ups": ["Overhand, dead hang start, chin over the bar, no swing.", "Pullups"],
  "Chin-ups": ["Underhand, shoulder width, chest to the bar, lower slow.", "Chin-Up"],
  "Dips": ["Slight forward lean, lower to about 90 degrees, press up. Shoulders down.", "Dips_-_Triceps_Version"],
  "KB push press": ["Rack the bell, small dip of the knees, drive it overhead. Lock out.", "One-Arm_Kettlebell_Push_Press"],
  "Renegade row": ["Plank on two bells, row one to the hip without the hips twisting.", "Alternating_Renegade_Row"],
  "Pike push-ups": ["Hips high, lower the head between the hands. Shoulder strength.", "Handstand_Push-Ups"],
  "Tempo push-ups": ["3 seconds down, chest to the floor, push up fast. Body one line.", "Pushups"],
  "KB clean and press": ["Clean the bell to the rack, then press overhead. Reset each rep.", "One-Arm_Kettlebell_Clean_and_Jerk"],
  "Dead hang": ["Hang from the bar, shoulders slightly engaged, breathe. Grip, spine and shoulders.", ""],
  "Lateral lunge": ["Goblet hold, big step to the side, sit into the hip, push back to the middle.", ""],
  "KB windmill": ["Bell locked out overhead, eyes on it, hinge sideways reaching the other hand down.", "Kettlebell_Windmill"],
  "Pallof press": ["Band or cable side-on at chest height. Press out, hold 2s, don't let it twist you.", "Pallof_Press"],
  "KB around the worlds": ["Pass the bell around your waist hand to hand. Hips still, core tight.", "Around_The_Worlds"],
  "Turkish get-up": ["Bell locked out above you, stand up step by step, then reverse it. Slow.", "Kettlebell_Turkish_Get-Up_Lunge_style"],
  "Lateral med-ball swings": ["Swing the ball side to side from hip to hip. Rotation from the core.", "Medicine_Ball_Full_Twist"],
  // kettlebell engine
  "KB swings": ["Hinge, snap the hips, float the bell to chest height. Arms are just hooks.", "One-Arm_Kettlebell_Swings"],
  "KB halos": ["Circle the bell around your head, close to the skull. Ribs down.", ""],
  "KB squeeze press": ["Squeeze the bell between the palms at the chest and press out. Chest on.", ""],
  "Reverse lunge": ["Step back, back knee toward the floor, drive through the front heel.", "Dumbbell_Rear_Lunge"],
  "Push-up + mountain climbers": ["One push-up, then 4 fast mountain climbers. Repeat.", "Mountain_Climbers"],
  "KB RDL": ["Bell in both hands, soft knees, hinge back, flat back, stand tall.", "Stiff-Legged_Barbell_Deadlift"],
  "Farmer's carry": ["Heavy bell in each hand, walk tall, no leaning. Grip and core.", "Farmers_Walk"],
  // running
  "A-skips": ["Skip with a high knee drive, fast foot strike under the hip. Punchy arms.", "Fast_Skipping"],
  "High knees": ["Fast, high knees over 20m. Stay on the balls of the feet.", ""],
  "Carioca": ["Sideways run crossing the feet in front and behind. Hips loose.", "Carioca_Quick_Step"],
  "Sprint": ["Fast but relaxed. Drive the arms, tall posture.", "Wind_Sprints"],
  "Walk back": ["Walk and get your breath back.", ""],
  "1km run": ["Even pace, no walking. Learn what 6:00 per km feels like.", "Running_Treadmill"],
  "Strides": ["Build smoothly to fast over 100m, then walk back.", "Wind_Sprints"],
  "Easy jog": ["Chatty pace. Shake the legs out.", "Jogging_Treadmill"],
  // core
  "Front plank": ["Straight line head to heel. Plate on the back. Brace hard, don't sag.", "Plank"],
  "Side plank": ["Stack shoulders and hips, lift high, weight on the top hip.", "Side_Bridge"],
  "Dead bug": ["Lower opposite arm and leg slowly, lower back glued to the floor.", "Dead_Bug"],
  "Hanging knee raise": ["No swing. Pull the knees to the chest with the abs, lower slow. Captain's chair or bar.", "Hanging_Leg_Raise"],
  "Stability ball pikes": ["Feet on the ball, pike the hips up high, roll back to a plank.", ""],
  "Body saw": ["Forearms on the ball, rock forward and back from the shoulders. Body rigid.", ""],
  "Stir the pot": ["Forearms on the ball, draw small circles each way. Hips still.", ""],
  "Ball plank knee raises": ["Feet on the ball in a plank, pull one knee to the chest at a time.", ""],
  "Dead bug ball pass": ["Pass the ball from hands to knees and back while lowering the opposite limbs.", "Dead_Bug"],
  "KB rotational plank": ["High plank by a bell, rotate and press it to the sky, back down, switch.", ""],
  "KB around-the-world plank": ["High plank, drag the bell in a circle under and around you. Hips still.", ""],
  "KB plank drag": ["High plank, reach under and drag the bell across. Don't let the hips rock.", ""],
  "Seated compression leg lifts": ["Sit tall, legs straight, hands by the hips. Lift both heels and hold briefly.", ""],
  "V-sit hold": ["Balance on the sit bones, legs and chest up in a V. Long spine.", ""],
  "Hanging knee raise around the worlds": ["Hanging, bring the knees up in a circle side to side. Captain's chair or bar.", "Hanging_Leg_Raise"],
  "Hollow hold": ["Lower back flat to the floor, arms and legs long and off the floor.", "Flutter_Kicks"],
  "Bear plank hold": ["On hands and toes, knees an inch off the floor, back flat. Breathe.", ""],
  // finishers
  "Row 500m": ["Legs, then back, then arms. Hard but hold your split.", "Rowing_Stationary"],
  "Med-ball slams": ["Big slams, full effort for the work window.", "Overhead_Slam"],
  "Bike sprints": ["All-out for the sprint, easy pedal for the rest.", "Bicycling_Stationary"],
  // recovery
  "Walk": ["Brisk but chatty. Can be split through the day.", "Trail_Running_Walking"],
  "Forward fold to deep squat": ["Fold, then sink into a deep squat. Flow between them slowly.", ""],
  "Tactical frog": ["Knees wide on all fours, rock the hips back and forward. Inner thighs and hips.", ""],
  "Elevated single-leg lifts": ["Seated, heel on a block, lift the straight leg off it. Active hamstring.", ""],
  "Cossack to hip rotations": ["Side lunge, then rotate the hip open and closed before switching.", ""],
  "Bird dog": ["On all fours, reach the opposite arm and leg long, hold 2s, switch. Hips level.", ""],
  "Foam roll": ["Slow rolling: legs, glutes, upper back. Pause on tight spots.", "Hamstring-SMR"],
  "Seated straddle reach": ["Legs wide, sit tall, walk the hands forward. Breathe into it.", ""],
  "90/90 hip switches": ["Switch knees side to side in the 90/90 position, slow.", ""],
  "Cossack reach": ["Side lunge, reach toward the straight leg's foot.", ""],
  "Frog hold": ["Deep wide squat, hands on the floor, elbows pushing the knees out.", ""],
  "Standing knee raise hold": ["Stand tall, lift one knee high and hold. Balance and hip flexors.", ""],
  "Leg swings": ["Hold a wall, swing the leg front to back, then side to side.", ""],
  "Roller squeeze leg lifts": ["Lying, squeeze the roller between the knees, lift the legs slowly.", ""],
  "Roller squeeze rock backs": ["Squeeze the roller between the knees, rock the knees toward the chest.", ""],
  "Scorpion cross-overs": ["Face down, swing one heel across toward the opposite hand. Slow.", ""],
  "Bear hover rock backs": ["Bear hold, rock the hips back toward the heels and forward.", ""],
  "Hindu push-ups": ["Downward dog, swoop the chest through to an upward dog, push back.", ""],
};

// ============================================================
//  PROGRAMME
// ============================================================
const T = (label, seconds, detail, rest) => ({ label, type: "time", seconds, detail, rest });
const R = (label, detail, rest) => ({ label, type: "reps", detail, rest });
const S = (label, detail, rest) => ({ label, type: "sets", detail, rest });
const M = (label, detail, rest) => ({ label, type: "manual", detail, rest });
const PR = "60-90s, till fresh";
const PLYO_NOTE = "Fresh legs, full rest. Soft, quiet landings. Stop the set the moment height or form drops.";

const PHASES = { 1: "Foundation", 2: "Build", 3: "Peak" };
const phaseOf = (week) => (week <= 4 ? 1 : week <= 10 ? 2 : 3);
// Foundation phase swaps the most reactive plyos for their simpler version
const FOUNDATION_SUB = {
  "Repeated broad jumps": ["Broad jump", (s) => `${s} x 4 · stick it`],
  "Tuck jumps": ["Squat jump", (s) => `${s} x 5 · stick it`],
  "Single-leg hops": ["Lateral line hops", (s) => `${s} x 10 each way`],
  "Hurdle hops": ["Pogo hops", (s) => `${s} x 20`],
  "Bulgarian split squat jumps": ["Split squat jumps", (s) => `${s} x 6 each leg`],
};

const PRIMERS = [
  { name: "Hip primer: 5 moves", note: "From your saves: move like you're 10 years younger.", items: [
    T("Cossack shift", 40, "40s"), T("Single-leg hip flexor rockback", 40, "40s, switch half way"), T("World's greatest stretch", 40, "40s, alternate sides"),
    T("90/90 hip switch with leg extension", 40, "40s"), T("90/90 hip reach", 40, "40s") ] },
  { name: "Hip + ankle primer", note: "From your saves: the full hip and ankle routine.", items: [
    T("Couch stretch", 40, "40s, switch half way"), T("90/90 hip rotations", 40, "40s"), T("Hip CARs", 40, "40s, switch half way"),
    T("Squat-to-stand", 40, "40s"), T("Knee-to-wall ankle rocks", 40, "40s, switch half way") ] },
  { name: "Strong-hips primer", note: "From your saves: mobility you can control, not just stretch.", items: [
    T("Figure 4", 40, "40s, switch half way"), T("Hurdler stretch", 40, "40s, switch half way"), T("Cossack shift", 40, "40s"),
    T("Deep squat knee taps", 40, "40s"), T("Inchworm", 40, "40s") ] },
];

const CORES = {
  X: (r, L) => ({ name: `Core: loaded holds · ${r} rounds`, note: "30s between moves, 1 min between rounds. Brace hard.", est: 10, rounds: r, items: [
    T("Front plank", L ? 40 : 50, L ? "12kg on back" : "20kg on back", "30s"),
    T("Side plank", 30, L ? "6kg · each side" : "10-12kg · each side", "30s"),
    M("Farmer's carry", "heavy · 40m", "30s"), R("Dead bug", "8 each side", "30s"), R("Hanging knee raise", "10-12 reps", "30s") ] }),
  Y: (r) => ({ name: `Core: gym ball · ${r} rounds`, note: "From your saves: rock solid abs from one ball. Control over speed.", est: 10, rounds: r, items: [
    R("Stability ball pikes", "10 reps", "30s"), R("Body saw", "10 reps", "30s"), R("Stir the pot", "8 each way", "30s"),
    R("Ball plank knee raises", "10 each side", "30s"), R("Dead bug ball pass", "8 each side", "30s") ] }),
  Z: (r) => ({ name: `Core: kettlebell planks · ${r} rounds`, note: "From your saves: force, rotation and stability under load.", est: 10, rounds: r, items: [
    R("KB rotational plank", "6 each side", "30s"), R("KB around-the-world plank", "6 each way", "30s"),
    R("KB plank drag", "8 each side", "30s"), R("Pallof press", "10 each side · 2s hold", "30s") ] }),
  W: (r, L) => ({ name: `Core: compression + hanging · ${r} rounds`, note: "From your saves: gymnast-style core. Long spine, slow reps.", est: 10, rounds: r, items: [
    R("Seated compression leg lifts", "10 reps", "30s"), T("V-sit hold", L ? 20 : 30, L ? "20s" : "30s", "30s"),
    R("Hanging knee raise around the worlds", "6 each way", "30s"), T("Hollow hold", 30, "30s", "30s"), T("Bear plank hold", 30, "30s", "30s") ] }),
};

const FINISHERS = {
  row: { name: "Finisher: row", est: 6, items: [M("Row 500m", "hard, hold your split")] },
  slam: { name: "Finisher: med-ball slams · 5 rounds", est: 6, rounds: 5, items: [T("Med-ball slams", 30, "30s on / 30s off", "30s")] },
  bike: { name: "Finisher: bike sprints", est: 6, items: [M("Bike sprints", "6 x 20s all-out / 40s easy")] },
  swings: { name: "Finisher: KB swings", est: 6, items: [M("KB swings", "5 x 15 · 30s rest")] },
  carry: { name: "Finisher: carries", est: 6, items: [M("Farmer's carry", "3 x 40m heavy · 60s rest")] },
  jog: { name: "Cool-down jog", est: 8, items: [T("Easy jog", 480, "8 min, easy")] },
};

const DAYS = {
  power1: { title: "Power: Jump & Land", kind: "train", watch: "High Intensity Interval Training",
    focus: "Vertical power. Box jumps and landings first, then strength for the legs, then core.",
    core: ["X", "Y", "Z"], fin: ["row", "slam", "bike"],
    build: ({ s, v }) => [
      { name: "Plyometrics: jump & land", note: PLYO_NOTE, est: 10, items: [
        [S("Pogo hops", `${s} x 20`, PR), S("Squat jump", `${s} x 5 · stick it`, PR), S("Box jump", `${s} x 5 · step down`, PR), S("Broad jump", `${s} x 4 · stick it`, PR)],
        [S("Explosive plate hops", `${s} x 8`, PR), S("Seated box jump", `${s} x 5`, PR), S("Box jump", `${s} x 5 · step down`, PR), S("Split squat jumps", `${s} x 6 each leg`, PR)],
        [S("Lateral line hops", `${s} x 10 each way`, PR), S("Tuck jumps", `${s} x 5`, PR), S("Repeated broad jumps", `${s} x 3 in a row`, PR), S("Step-up jumps", `${s} x 6 each leg`, PR)],
      ][v] },
      { name: "Strength: legs for power", note: "Controlled and full range. 90s between sets.", est: 16, items: [
        [S("Goblet squat", `${s} x 10`, "90s"), S("Single-leg RDL", `${s} x 8 each`, "90s"), S("Bulgarian split squat", `${s} x 8 each`, "90s")],
        [S("KB sumo deadlift", `${s} x 10`, "90s"), S("Reverse lunge and press", `${s} x 8 each`, "90s"), S("Cossack squat", `${s} x 8 each`, "90s")],
        [S("Explosive box squat", `${s} x 6 · drive up fast`, "2 min"), S("Step-up with knee drive", `${s} x 8 each`, "90s"), T("Copenhagen plank", 20, `${s} x 20s each side`, "45s")],
      ][v] },
    ] },
  upper: { title: "Strength: Pull, Push & Core", kind: "train", watch: "Functional Strength Training",
    focus: "Explosive upper body while fresh, then pulling and pressing strength, then core.",
    core: ["W", "X", "Y"], fin: ["swings", "carry", "row"],
    build: ({ s, v }) => [
      { name: "Explosive upper", note: "Every rep fast. Full rest between sets.", est: 6, items: [
        [S("Explosive press-ups", `${s} x 5`, "90s"), S("Med-ball chest pass", `${s} x 8`, "60s")],
        [S("Explosive press-ups", `${s} x 5`, "90s"), S("Med-ball overhead slam", `${s} x 8`, "60s")],
        [S("Explosive press-ups", `${s} x 5`, "90s"), S("Med-ball scoop toss", `${s} x 6 each side`, "60s")],
      ][v] },
      { name: "Strength: pull & push", note: "Full range, control the lowering. 90s-2 min between sets.", est: 16, items: [
        [S("Pull-ups", `${s} x 6-8`, "2 min"), S("Dips", `${s} x 8-12`, "2 min"), S("KB push press", `${s} x 8 each`, "90s"), S("Renegade row", `${s} x 8 each`, "90s")],
        [S("Chin-ups", `${s} x 6-8`, "2 min"), S("Pike push-ups", `${s} x 8-10`, "2 min"), S("Renegade row", `${s} x 8 each`, "90s"), S("Tempo push-ups", `${s} x 12 · 3s down`, "90s")],
        [S("Pull-ups", `${s} x 6-8`, "2 min"), S("KB clean and press", `${s} x 6 each`, "90s"), S("Dips", `${s} x 8-12`, "2 min"), M("Dead hang", "2 x max · aim for 60s", "90s")],
      ][v] },
    ] },
  power2: { title: "Power: Bound & Rotate", kind: "train", watch: "High Intensity Interval Training",
    focus: "Side-to-side power and rotation: the athletic stuff. Then single-leg strength and core.",
    core: ["Z", "W", "X"], fin: ["slam", "bike", "row"],
    build: ({ s, v }) => [
      { name: "Plyometrics: bound & rotate", note: PLYO_NOTE, est: 10, items: [
        [S("Skater bounds", `${s} x 5 each side`, PR), S("Lateral line hops", `${s} x 10 each way`, PR), S("Lateral split squat jumps", `${s} x 5 each`, PR), S("Med-ball rotational throw", `${s} x 6 each side`, PR)],
        [S("Single-leg hops", `${s} x 4 each leg`, PR), T("Side-to-side box shuffle", 20, `${s} x 20s`, PR), S("Bulgarian split squat jumps", `${s} x 5 each`, PR), S("Med-ball overhead slam", `${s} x 8`, PR)],
        [S("Hurdle hops", `${s} x 5`, PR), S("Skater bounds", `${s} x 5 each side`, PR), S("Split squat jumps", `${s} x 6 each leg`, PR), S("Med-ball scoop toss", `${s} x 6 each side`, PR)],
      ][v] },
      { name: "Strength: single-leg & rotation", note: "Own every position. Slow on the way down.", est: 15, items: [
        [S("Lateral lunge", `${s} x 8 each · goblet`, "90s"), S("KB windmill", "3 x 5 each side", "60s"), R("Pallof press", `${s} x 10 each side`, "45s")],
        [S("Cossack squat", `${s} x 8 each`, "90s"), S("Single-leg RDL", `${s} x 8 each`, "90s"), R("KB around the worlds", "3 x 10 each way", "45s")],
        [S("Reverse lunge and press", `${s} x 8 each`, "90s"), S("Turkish get-up", "3 x 2 each side", "90s"), R("Lateral med-ball swings", "3 x 10 each side", "45s")],
      ][v] },
    ] },
  engine: { title: "Engine: Kettlebell Conditioning", kind: "train", watch: "High Intensity Interval Training",
    focus: "The big calorie day. Kettlebell conditioning from your saves, then core.",
    core: ["Y", "Z", "W"], fin: ["carry", "bike", "jog"],
    build: ({ v, phase, lighter }) => {
      const rr = lighter ? 3 : phase === 1 ? 4 : 5;
      return [
        { name: "Plyo primer", note: "Two quick sets to wake up the springs.", est: 4, items: [S("Pogo hops", "2 x 20", "60s"), S("Broad jump", "2 x 3 · stick it", "60s")] },
        [
          { name: `250-rep set · ${rr} rounds of 10 each`, note: "From your saves: 5 moves, 1 kettlebell. 1 min between rounds.", est: 18, rounds: rr, items: [
            R("KB swings", "10"), R("KB halos", "10 (5 each way)"), R("KB around the worlds", "10"), R("KB sumo deadlift", "10"), R("KB squeeze press", "10")] },
          { name: `20-min KB circuit · ${lighter ? 2 : 3} rounds`, note: "From your saves: 30s on, 30s off.", est: 20, rounds: lighter ? 2 : 3, items: [
            T("KB swings", 30, "30s on", "30s"), T("Goblet squat", 30, "30s on", "30s"), T("Reverse lunge", 30, "30s on", "30s"),
            T("Push-up + mountain climbers", 30, "30s on", "30s"), T("KB RDL", 30, "30s on", "30s"), T("KB around the worlds", 30, "30s on", "30s")] },
          { name: "Swing + get-up EMOM · 12 min", note: "Odd minutes: 15 swings. Even minutes: 1 get-up each side.", est: 14, items: [
            M("KB swings", "15 on odd minutes"), M("Turkish get-up", "1 each side on even minutes"), M("Farmer's carry", "then 3 x 40m heavy")] },
        ][v],
      ];
    } },
  speed: { title: "Athletic: Speed & Run", kind: "train", watch: "Running",
    focus: "Running mechanics and speed, working toward the 1km and 100m tests. Then core.",
    core: ["X", "W", "Z"], fin: ["jog", "jog", "jog"],
    build: ({ v, phase, lighter }) => {
      const n = (lighter ? 4 : 6) + (phase - 1) * 2;
      return [
        { name: "Running drills", note: "Sharpen the mechanics and wake up the springs before going fast.", est: 5, items: [
          M("A-skips", "2 x 20m"), M("High knees", "2 x 20m"), S("Pogo hops", "2 x 15"), M("Carioca", "2 x 20m each way")] },
        [
          { name: `Sprints · ${n} x 15s fast / 45s walk`, note: "Track or treadmill. Fast but relaxed.", est: 12, rounds: n, items: [T("Sprint", 15, "fast"), T("Walk back", 45, "recover")] },
          { name: "1km tempo repeats", note: "Practising the benchmark: 1km under 6 minutes.", est: 14, items: [M("1km run", `${phase === 1 || lighter ? 2 : 3} x 1km @ 6:00 pace · 2 min rest`)] },
          { name: "Strides to 100m", note: "Building toward the 100m in under 15 seconds test.", est: 10, items: [M("Strides", `${lighter ? 4 : 6} x 100m, build to fast · walk back`)] },
        ][v],
      ];
    } },
  rec1: { title: "Recovery: Mobility & Flush", kind: "recover", watch: "Flexibility",
    focus: "Light day. Easy walk for calories, the active-rest mobility session from your saves, light core.",
    build: () => [
      { name: "Easy walk · zone 2", note: "Brisk but chatty. Can be split through the day. This is most of today's burn.", est: 30, items: [T("Walk", 30 * 60, "30-45 min, brisk")] },
      { name: "Mobility: active rest session", note: "From your saves: the 'Mobility Monday' active-rest routine.", est: 12, items: [
        T("Forward fold to deep squat", 120, "2 min, flow between"), R("Deep squat knee taps", "10 each side"), R("Tactical frog", "10 slow reps"),
        R("Elevated single-leg lifts", "10 each leg"), R("Cossack to hip rotations", "8 each side · light")] },
      { name: "Light core activation", note: "Just switch it on. No weight, no grinding.", est: 5, items: [R("Bird dog", "10 each side"), R("Dead bug", "8 each side · bodyweight")] },
      { name: "Foam roll + hang", est: 10, items: [T("Foam roll", 480, "8 min: legs, glutes, upper back"), M("Dead hang", "2 x 30-60s")] },
    ] },
  rec2: { title: "Recovery: Reset & Walk", kind: "recover", watch: "Flexibility",
    focus: "Light day. A long easy walk, open the hips, reset the lower back.",
    build: () => [
      { name: "Long walk · zone 2", note: "Easy pace. Can be split through the day.", est: 45, items: [T("Walk", 45 * 60, "45-60 min, easy")] },
      { name: "Hips: 6 moves x 30s", note: "From your saves: 34 years of kicking, these keep the hips open.", est: 6, items: [
        T("Seated straddle reach", 30, "30s"), T("90/90 hip switches", 30, "30s"), T("Cossack reach", 30, "30s"),
        T("Frog hold", 30, "30s"), T("Standing knee raise hold", 30, "30s, 15s each leg"), T("Leg swings", 30, "30s, front and side")] },
      { name: "Lower back reset (foam roller)", note: "From your saves: 10 slow reps per move.", est: 6, items: [
        R("Roller squeeze leg lifts", "10 slow"), R("Roller squeeze rock backs", "10 slow"), R("Scorpion cross-overs", "10 slow"), R("Bear hover rock backs", "10 slow")] },
      { name: "Daily 30 + hang", est: 5, items: [R("Hindu push-ups", "10-15 reps"), M("Dead hang", "2 x 30-60s")] },
    ] },
};
// Weekday (0 = Sunday) -> session
const SCHEDULE = { 1: "power1", 2: "upper", 3: "rec1", 4: "power2", 5: "engine", 6: "speed", 0: "rec2" };
const DAY_ORDER = ["power1", "upper", "rec1", "power2", "engine", "speed", "rec2"];
const DAY_SHORT = { power1: "Mon", upper: "Tue", rec1: "Wed", power2: "Thu", engine: "Fri", speed: "Sat", rec2: "Sun" };

const buildSession = (dayKey, week, variant, length, lighter) => {
  const def = DAYS[dayKey];
  const phase = phaseOf(week);
  const s = Math.max(2, (phase === 1 ? 3 : 4) - (lighter ? 1 : 0));
  const rounds = lighter || phase === 1 ? 2 : 3;
  const sub = (it) => {
    if (phase !== 1 || !FOUNDATION_SUB[it.label]) return it;
    const [label, d] = FOUNDATION_SUB[it.label];
    return { ...it, label, detail: d(s) };
  };
  let blocks;
  if (def.kind === "recover") {
    blocks = def.build();
  } else {
    const skip = length === 45 ? 3 : 5;
    const main = def.build({ s, v: variant, phase, lighter }).map((b) => ({ ...b, items: b.items.map(sub) }));
    blocks = [
      { name: "Skip rope", warmup: true, est: skip, note: "Light on the feet, find a rhythm, mix in footwork.", items: [T("Skip rope", skip * 60, `${skip} min · easy`)] },
      { ...PRIMERS[variant], warmup: true, est: 5 },
      ...main,
      CORES[def.core[variant]](rounds, lighter),
    ];
    if (length === 60) blocks.push(FINISHERS[def.fin[variant]]);
  }
  return { key: dayKey, title: def.title, kind: def.kind, watch: def.watch, focus: def.focus, blocks,
    est: blocks.reduce((a, b) => a + (b.est || 0), 0), phase, lighter };
};

// ============================================================
//  CALORIES: Mifflin-St Jeor + the 7,700 kcal per kg rule
// ============================================================
const planFor = (p, kg, today) => {
  const age = p.age || 35;
  const bmr = 10 * kg + 6.25 * p.heightCm - 5 * age + (p.sex === "female" ? -161 : 5);
  const everyday = bmr * 1.3;                                  // daily life without workouts
  const daysLeft = Math.max(7, daysBetween(today, p.targetDate));
  const toLose = Math.max(0, kg - p.goalWeight);
  const rawDeficit = (toLose * 7700) / daysLeft;
  const deficit = Math.min(rawDeficit, 1000);                  // never more than 1,000 a day
  const scale = kg / 87;
  const burnTrain = Math.round((700 * scale) / 10) * 10;      // Apple Watch Active, training day
  const burnRecover = Math.round((400 * scale) / 10) * 10;    // Apple Watch Active, recovery day
  const realExercise = ((5 * burnTrain + 2 * burnRecover) / 7) * 0.7; // watches overstate the burn
  const eat = Math.max(Math.round(bmr / 50) * 50, Math.round((everyday + realExercise - deficit) / 50) * 50);
  const protein = Math.round((2 * p.goalWeight) / 5) * 5;
  return { bmr: Math.round(bmr), eat, protein, burnTrain, burnRecover, weekly: 5 * burnTrain + 2 * burnRecover,
    perWeek: toLose / (daysLeft / 7), deficit: Math.round(deficit), capped: rawDeficit > 1000, toLose, daysLeft, ageMissing: !p.age };
};

// ============================================================
//  10 PHYSICAL TESTS (from your saves)
// ============================================================
const TESTS = [
  "Bench press 1 x bodyweight, 1 clean rep",
  "Squat 1.5 x bodyweight, full depth",
  "Deadlift 2 x bodyweight, 1 rep",
  "Run 1km in under 6 minutes",
  "10 strict pull-ups, dead hang to chin over bar",
  "50 push-ups unbroken, chest to floor",
  "2-minute plank, straight line",
  "Sprint 100m in under 15 seconds",
  "Farmer's carry your bodyweight for 50m",
  "Touch your toes, flat-footed",
];

const PRINCIPLES = [
  "Strong core, athletic, mobile: every session hits all three.",
  "Plyos first, while fresh. Stop a set when height or form drops.",
  "5 hard days, 2 light recovery days. Move every day.",
  "The cut is mostly food: hit the eat target and the protein. Training keeps the muscle.",
  "Log Active calories (not Total) from your Watch.",
  "No skill moves (no muscle-ups, levers or pistols). Accessible and sustainable.",
];

const MEALS = [
  ["Grilled chicken power salad", "about 400 kcal, 55g protein", "@trayreborn"],
  ["Protein oats with berries for breakfast", "filling, easy to repeat", "@taylorallwell__2.0"],
  ["Crispy carrot wrap with chilli chicken", "high protein, lower carb", "@ashmeredith11"],
  ["Jerk chicken poppers", "250 kcal, 25g protein a serving", "@itzpmartin"],
  ["Garlic parmesan chicken sheet-pan wraps", "batch for the week", "@jalalsamfit"],
  ["Sweet potato, steak and avocado crema", "post-training meal", "@foodbybrandon_"],
  ["Potato taco shells for burger night", "macro-friendly swap for buns", "@alexastancofit"],
  ["Lasagna-style wrap bake", "comfort food, lighter", "@recipesbyvictoria"],
  ["Low-calorie sweet snacks", "for the evening sweet tooth", "@foodiesguide__"],
  ["Mediterranean whole-food day", "oily fish, veg, olive oil, fibre", "@risytraining"],
  ["Banana with a pinch of sea salt", "quick fuel before a session", "@factsdailyy"],
];
const FOOD_RULES = [
  "1kg of fat is about 7,700 kcal. Your daily target already builds that in.",
  "You can't out-train a bad diet: watches overstate the burn and the body compensates.",
  "Log food for the first 2 weeks as a check. Most people find too little protein.",
  "Pick foods that keep you full for the calories: protein, veg, fruit, potatoes, oats.",
  "Get the basics right first: sleep, stress, food. The fat comes off easier.",
];

// ============================================================
//  UI PIECES
// ============================================================
const card = { background: "#111", border: "1px solid #1f1f1f", borderRadius: 14, padding: 16, marginBottom: 14 };
const lab = { fontFamily: MONO, fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase", color: "#888" };
const btn = (primary) => ({ width: "100%", padding: 16, borderRadius: 14, border: primary ? "none" : "1px solid #262626",
  background: primary ? ACCENT : "transparent", color: primary ? "#0a0a0a" : "#aaa", fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: SANS });
const chip = (on, c = ACCENT) => ({ padding: "8px 12px", borderRadius: 999, cursor: "pointer", fontSize: 12, fontWeight: 600, fontFamily: MONO,
  border: on ? `1.5px solid ${c}` : "1px solid #262626", background: on ? `${c}1f` : "#111", color: on ? "#fff" : "#888" });
const inp = { background: "#0d0d0d", border: "1px solid #262626", borderRadius: 10, color: "#e5e5e5", padding: "10px 12px", fontSize: 14, fontFamily: MONO, boxSizing: "border-box" };
const linkBtn = { background: "none", border: "none", color: "#666", fontSize: 13, cursor: "pointer", fontFamily: MONO, padding: 0 };

function Timer({ seconds }) {
  const [rem, setRem] = useState(seconds);
  const [run, setRun] = useState(false);
  const endRef = useRef(null);
  useEffect(() => { setRem(seconds); setRun(false); endRef.current = null; }, [seconds]);
  // timestamp-based: keeps correct time if the phone locks or you switch apps
  useEffect(() => {
    if (!run) return;
    const tick = () => {
      const left = Math.max(0, Math.round((endRef.current - Date.now()) / 1000));
      setRem(left);
      if (left <= 0) { setRun(false); try { navigator.vibrate && navigator.vibrate([120, 60, 120]); } catch { /* ignore */ } }
    };
    tick();
    const id = setInterval(tick, 250);
    const onVis = () => { if (!document.hidden) tick(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", onVis); };
  }, [run]);
  const done = rem === 0, pct = ((seconds - rem) / seconds) * 100;
  const onClick = () => {
    if (done) { setRem(seconds); endRef.current = null; }
    else if (run) setRun(false);
    else { endRef.current = Date.now() + rem * 1000; setRun(true); }
  };
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 8 }}>
      <button onClick={onClick} style={{ background: done ? "#1f3a2e" : run ? "#2a2a2a" : ACCENT, color: done ? GREEN : run ? "#fff" : "#0a0a0a",
        border: "none", borderRadius: 999, padding: "6px 16px", fontWeight: 700, fontSize: 13, cursor: "pointer", minWidth: 90, fontFamily: MONO }}>
        {done ? "reset" : run ? "pause" : "start"}
      </button>
      <div style={{ flex: 1 }}>
        <div style={{ fontFamily: MONO, fontSize: 22, fontWeight: 700, color: done ? GREEN : "#fff", lineHeight: 1 }}>{fmtTime(rem)}</div>
        <div style={{ height: 3, background: "#262626", borderRadius: 2, marginTop: 6, overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${pct}%`, background: ACCENT, transition: "width 0.25s linear" }} />
        </div>
      </div>
    </div>
  );
}

// two stills (start / finish), tap to flip, no auto-motion
function ExImg({ id, alt }) {
  const [frame, setFrame] = useState(0);
  const st = (v) => ({ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: "left center", opacity: v ? 1 : 0, transition: "opacity 0.2s" });
  return (
    <div onClick={() => setFrame((f) => 1 - f)} role="button" aria-label={`${alt} positions, tap to flip`}
      style={{ position: "relative", height: 170, marginTop: 10, borderRadius: 10, cursor: "pointer", overflow: "hidden", background: "#0d0d0d", border: "1px solid #1f1f1f" }}>
      <img src={`${EXDB}${id}/0.jpg`} alt={`${alt}, start`} style={st(frame === 0)} />
      <img src={`${EXDB}${id}/1.jpg`} alt={`${alt}, finish`} style={st(frame === 1)} />
      <span style={{ position: "absolute", right: 8, bottom: 8, fontSize: 10, fontWeight: 700, fontFamily: MONO, letterSpacing: "0.08em", textTransform: "uppercase",
        background: "rgba(10,10,10,0.75)", color: ACCENT, borderRadius: 6, padding: "3px 8px" }}>{frame === 0 ? "start · tap to flip" : "finish · tap to flip"}</span>
    </div>
  );
}

function Bar({ pct, color = ACCENT }) {
  return (
    <div style={{ height: 6, background: "#222", borderRadius: 3, overflow: "hidden", marginTop: 8 }}>
      <div style={{ height: "100%", width: `${Math.max(0, Math.min(100, pct))}%`, background: color, transition: "width 0.4s" }} />
    </div>
  );
}

function WeightChart({ weights, p }) {
  const W = 320, H = 150, pad = 26;
  const total = Math.max(1, daysBetween(p.startDate, p.targetDate));
  const pts = [...weights].sort((a, b) => (a.date < b.date ? -1 : 1));
  const all = [p.startWeight, p.goalWeight, ...pts.map((w) => w.kg)];
  const hi = Math.ceil(Math.max(...all) + 1), lo = Math.floor(Math.min(...all) - 1);
  const x = (d) => pad + (Math.max(0, Math.min(total, daysBetween(p.startDate, d))) / total) * (W - pad * 2);
  const y = (kg) => pad / 2 + ((hi - kg) / (hi - lo)) * (H - pad);
  const line = pts.map((w) => `${x(w.date)},${y(w.kg)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }} role="img" aria-label="Weight trend against the target line">
      <line x1={x(p.startDate)} y1={y(p.startWeight)} x2={x(p.targetDate)} y2={y(p.goalWeight)} stroke="#444" strokeDasharray="4 4" strokeWidth="1.5" />
      <text x={pad} y={H - 4} fill="#666" fontSize="9" fontFamily="monospace">{p.startDate}</text>
      <text x={W - pad} y={H - 4} fill="#666" fontSize="9" fontFamily="monospace" textAnchor="end">{p.targetDate}</text>
      <text x={4} y={y(hi) + 8} fill="#666" fontSize="9" fontFamily="monospace">{hi}kg</text>
      <text x={4} y={y(lo)} fill="#666" fontSize="9" fontFamily="monospace">{lo}kg</text>
      {pts.length > 1 && <polyline points={line} fill="none" stroke={ACCENT} strokeWidth="2" />}
      {pts.map((w, i) => <circle key={i} cx={x(w.date)} cy={y(w.kg)} r="3" fill={ACCENT} />)}
    </svg>
  );
}

// ============================================================
//  APP
// ============================================================
const freshState = () => {
  const today = localDate();
  return {
    profile: { age: null, heightCm: 175, sex: "male", startWeight: 87, goalWeight: 77, startDate: today, targetDate: addMonths(today, 4), length: 60 },
    weights: [{ date: today, kg: 87 }],
    log: [], habits: {}, tests: [], deloadNext: false,
  };
};

export default function App() {
  const [st, setSt] = useState(null);
  const [screen, setScreen] = useState("today");
  const [pick, setPick] = useState(null);          // { dayKey, variant, length }
  const [itemLog, setItemLog] = useState({});
  const [feel, setFeel] = useState(null);
  const [niggle, setNiggle] = useState(null);
  const [notes, setNotes] = useState("");
  const [cals, setCals] = useState("");
  const [viewLog, setViewLog] = useState(null);
  const [wInput, setWInput] = useState("");
  const [testDraft, setTestDraft] = useState({});
  const [showPrinciples, setShowPrinciples] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => { setSt(storage.get(KEY) || freshState()); }, []);
  const save = useCallback((updater) => setSt((s) => { const n = typeof updater === "function" ? updater(s) : updater; storage.set(KEY, n); return n; }), []);

  if (!st) return <div style={{ background: "#0a0a0a", minHeight: "100vh" }} />;

  const today = localDate();
  const p = st.profile;
  const kg = [...st.weights].sort((a, b) => (a.date < b.date ? -1 : 1)).slice(-1)[0]?.kg || p.startWeight;
  const plan = planFor(p, kg, today);
  const week = Math.max(1, Math.floor(daysBetween(p.startDate, today) / 7) + 1);
  const totalWeeks = Math.max(1, Math.ceil(daysBetween(p.startDate, p.targetDate) / 7));
  const phase = phaseOf(week);
  const lighterWeek = week % 4 === 0;
  const autoVariant = (week - 1) % 3;
  const todayKey = SCHEDULE[parseDate(today).getDay()];
  const cur = pick || { dayKey: todayKey, variant: autoVariant, length: p.length || 60 };
  const lighter = lighterWeek || st.deloadNext;
  const session = buildSession(cur.dayKey, week, cur.variant, cur.length, lighter);
  const isTrain = session.kind === "train";
  const burnTarget = isTrain ? plan.burnTrain : plan.burnRecover;
  const ws = weekStartOf(today);
  const weekCals = st.log.filter((l) => l.date >= ws).reduce((a, l) => a + (Number(l.calories) || 0), 0);
  const todayCals = st.log.filter((l) => l.date === today).reduce((a, l) => a + (Number(l.calories) || 0), 0);
  const habits = st.habits[today] || {};
  const lostSoFar = Math.max(0, p.startWeight - kg);

  const page = { background: "radial-gradient(circle at 30% 0%, #181818 0%, #0a0a0a 55%)", minHeight: "100vh", color: "#e5e5e5",
    padding: "24px 16px 110px", fontFamily: SANS };
  const wrap = { maxWidth: 640, margin: "0 auto" };
  const font = <style>{`@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;700&family=JetBrains+Mono:wght@400;700&display=swap');`}</style>;
  const go = (s) => { setScreen(s); window.scrollTo({ top: 0 }); };

  const nav = (
    <div style={{ position: "fixed", left: 0, right: 0, bottom: 0, background: "rgba(10,10,10,0.96)", borderTop: "1px solid #1f1f1f", zIndex: 10 }}>
      <div style={{ ...wrap, display: "flex" }}>
        {[["today", "Today"], ["progress", "Progress"], ["food", "Food"], ["settings", "Settings"]].map(([k, t]) => (
          <button key={k} onClick={() => go(k)} style={{ flex: 1, padding: "14px 4px 18px", background: "none", border: "none", cursor: "pointer",
            color: screen === k ? ACCENT : "#777", fontFamily: MONO, fontSize: 12, fontWeight: 700, letterSpacing: "0.06em" }}>{t}</button>
        ))}
      </div>
    </div>
  );

  const toggleHabit = (h) => save((s) => ({ ...s, habits: { ...s.habits, [today]: { ...(s.habits[today] || {}), [h]: !(s.habits[today] || {})[h] } } }));
  const logWeight = () => {
    const v = parseFloat(wInput);
    if (!v || v < 30 || v > 300) return;
    save((s) => ({ ...s, weights: [...s.weights.filter((w) => w.date !== today), { date: today, kg: Math.round(v * 10) / 10 }] }));
    setWInput("");
  };

  // ---------------- TODAY ----------------
  if (screen === "today") {
    return (
      <div style={page}>{font}<div style={wrap}>
        <div style={{ ...lab, color: "#666" }}>{prettyDate(today)}</div>
        <h1 style={{ fontSize: 34, fontWeight: 700, margin: "4px 0 2px", color: "#fff", letterSpacing: "-0.03em" }}>{isTrain ? "TRAIN" : "RECOVER"}</h1>
        <p style={{ color: "#888", fontSize: 13, margin: "0 0 18px", fontFamily: MONO }}>
          Week {week} of {totalWeeks} · {PHASES[phase]}{lighterWeek ? " · lighter week" : ""}
        </p>

        {/* today's session */}
        <div style={{ border: `1px solid ${isTrain ? ACCENT : BLUE}`, borderRadius: 16, padding: 18, marginBottom: 14, background: isTrain ? "rgba(212,255,63,0.04)" : "rgba(125,154,255,0.05)" }}>
          <div style={{ ...lab, color: isTrain ? ACCENT : BLUE }}>{isTrain ? "Training" : "Light recovery"} · ~{session.est} min</div>
          <div style={{ fontSize: 21, fontWeight: 700, color: "#fff", marginTop: 6 }}>{session.title}</div>
          <div style={{ fontSize: 13, color: "#aaa", marginTop: 6, lineHeight: 1.5 }}>{session.focus}</div>
          {st.deloadNext && <div style={{ fontSize: 12, color: AMBER, marginTop: 8 }}>⚑ Backing off today: you flagged a rough one last time. One less set everywhere.</div>}
          {isTrain && (
            <>
              <div style={{ ...lab, marginTop: 14, marginBottom: 8 }}>Version (changes weekly)</div>
              <div style={{ display: "flex", gap: 8 }}>
                {[0, 1, 2].map((i) => <button key={i} onClick={() => setPick({ ...cur, variant: i })} style={chip(cur.variant === i)}>{"ABC"[i]}{i === autoVariant ? " · this week" : ""}</button>)}
              </div>
              <div style={{ ...lab, marginTop: 14, marginBottom: 8 }}>Time</div>
              <div style={{ display: "flex", gap: 8 }}>
                {[45, 60].map((m) => <button key={m} onClick={() => setPick({ ...cur, length: m })} style={chip(cur.length === m)}>{m} min</button>)}
              </div>
            </>
          )}
          <div style={{ ...lab, marginTop: 14, marginBottom: 8 }}>Swap session</div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {DAY_ORDER.map((k) => (
              <button key={k} onClick={() => setPick({ ...cur, dayKey: k })} style={{ ...chip(cur.dayKey === k, DAYS[k].kind === "train" ? ACCENT : BLUE), padding: "6px 10px", fontSize: 11 }}>
                {DAY_SHORT[k]}{k === todayKey ? " (today)" : ""}
              </button>
            ))}
          </div>
          <button onClick={() => { setItemLog({}); setFeel(null); setNiggle(null); setNotes(""); setCals(""); go("session"); }} style={{ ...btn(true), marginTop: 16 }}>
            Start {isTrain ? "session" : "recovery"}
          </button>
        </div>

        {/* today's targets */}
        <div style={card}>
          <div style={lab}>Today's targets</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 10 }}>
            <div>
              <div style={{ fontSize: 12, color: "#888" }}>Burn (Watch Active)</div>
              <div style={{ fontFamily: MONO, fontSize: 22, fontWeight: 700, color: "#fff" }}>{fmtN(todayCals)}<span style={{ fontSize: 13, color: "#666" }}> / {fmtN(burnTarget)}</span></div>
              <Bar pct={(todayCals / burnTarget) * 100} />
            </div>
            <div>
              <div style={{ fontSize: 12, color: "#888" }}>Eat</div>
              <div style={{ fontFamily: MONO, fontSize: 22, fontWeight: 700, color: "#fff" }}>~{fmtN(plan.eat)}<span style={{ fontSize: 13, color: "#666" }}> kcal</span></div>
              <div style={{ fontSize: 12, color: ACCENT, fontFamily: MONO, marginTop: 6 }}>{plan.protein}g+ protein</div>
            </div>
          </div>
          {plan.ageMissing && <div style={{ fontSize: 12, color: AMBER, marginTop: 12 }}>Add your age in Settings to sharpen these numbers.</div>}
        </div>

        {/* daily habits */}
        <div style={card}>
          <div style={lab}>Every day</div>
          {[["hang", "Dead hang · 2 x 30-60s", "grip, spine, shoulders"], ["hips", "Hip routine · 10 min", "the session primer counts"], ["steps", "10,000 steps", "the easy calorie burner"]].map(([k, t, sub]) => (
            <button key={k} onClick={() => toggleHabit(k)} style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", background: "none", border: "none", padding: "10px 0", cursor: "pointer", textAlign: "left", borderTop: k === "hang" ? "none" : "1px solid #1c1c1c" }}>
              <span style={{ width: 24, height: 24, borderRadius: 7, border: habits[k] ? "none" : "1.5px solid #333", background: habits[k] ? GREEN : "transparent", color: "#0a0a0a", fontWeight: 800, fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{habits[k] ? "✓" : ""}</span>
              <span>
                <span style={{ display: "block", fontSize: 14, color: habits[k] ? "#888" : "#e5e5e5", fontFamily: SANS }}>{t}</span>
                <span style={{ display: "block", fontSize: 11, color: "#666", fontFamily: MONO }}>{sub}</span>
              </span>
            </button>
          ))}
        </div>

        {/* weekly burn */}
        <div style={card}>
          <div style={{ display: "flex", justifyContent: "space-between" }}><span style={lab}>Weekly burn (Mon-Sun)</span><span style={{ ...lab, color: "#666" }}>Active kcal</span></div>
          <div style={{ fontFamily: MONO, fontSize: 22, fontWeight: 700, color: "#fff", marginTop: 8 }}>{fmtN(weekCals)}<span style={{ fontSize: 13, color: "#666" }}> / {fmtN(plan.weekly)}</span></div>
          <Bar pct={(weekCals / plan.weekly) * 100} />
          <div style={{ fontSize: 12, color: weekCals >= plan.weekly ? GREEN : "#888", marginTop: 8, fontFamily: MONO }}>
            {weekCals >= plan.weekly ? "weekly target hit" : `${fmtN(plan.weekly - weekCals)} kcal to go this week`}
          </div>
        </div>

        {/* weight */}
        <div style={card}>
          <div style={lab}>Weight</div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginTop: 8, flexWrap: "wrap" }}>
            <span style={{ fontFamily: MONO, fontSize: 24, fontWeight: 700, color: "#fff" }}>{kg}kg</span>
            <span style={{ fontFamily: MONO, fontSize: 13, color: "#888" }}>goal {p.goalWeight}kg · {plan.toLose.toFixed(1)}kg to go</span>
          </div>
          <Bar pct={(lostSoFar / Math.max(0.1, p.startWeight - p.goalWeight)) * 100} />
          <div style={{ fontSize: 12, color: "#888", marginTop: 8, fontFamily: MONO }}>needed pace {plan.perWeek.toFixed(2)}kg a week · {plan.daysLeft} days left</div>
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <input type="number" inputMode="decimal" value={wInput} onChange={(e) => setWInput(e.target.value)} placeholder="today's weight (kg)" style={{ ...inp, flex: 1 }} />
            <button onClick={logWeight} style={{ background: ACCENT, color: "#0a0a0a", border: "none", borderRadius: 10, padding: "10px 16px", fontWeight: 700, cursor: "pointer" }}>log</button>
          </div>
        </div>

        {/* principles */}
        <div style={card}>
          <button onClick={() => setShowPrinciples((x) => !x)} style={{ width: "100%", background: "none", border: "none", cursor: "pointer", display: "flex", justifyContent: "space-between", padding: 0 }}>
            <span style={lab}>Training principles</span><span style={{ ...lab, color: "#666" }}>{showPrinciples ? "hide" : "show"}</span>
          </button>
          {showPrinciples && <ul style={{ margin: "12px 0 0", padding: 0, listStyle: "none" }}>
            {PRINCIPLES.map((t, i) => <li key={i} style={{ fontSize: 13, color: "#cfcf9a", lineHeight: 1.45, padding: "4px 0 4px 16px", position: "relative" }}><span style={{ position: "absolute", left: 0, color: ACCENT }}>·</span>{t}</li>)}
          </ul>}
        </div>
      </div>{nav}</div>
    );
  }

  // ---------------- SESSION ----------------
  if (screen === "session") {
    const pill = (on, c) => ({ padding: "6px 13px", borderRadius: 999, cursor: "pointer", fontSize: 11, fontWeight: 700, fontFamily: MONO,
      border: on ? "none" : "1px solid #2a2a2a", background: on ? c : "transparent", color: on ? "#0a0a0a" : "#888" });
    return (
      <div style={page}>{font}<div style={wrap}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <button onClick={() => go("today")} style={linkBtn}>‹ back to today</button>
          <span style={{ fontFamily: MONO, fontSize: 12, color: "#666" }}>~ {session.est} min</span>
        </div>
        <div style={{ ...lab, color: isTrain ? ACCENT : BLUE, marginTop: 10 }}>
          {isTrain ? `${PHASES[session.phase]} · version ${"ABC"[cur.variant]} · ${cur.length} min` : "Light recovery"}{session.lighter ? " · lighter" : ""}
        </div>
        <h1 style={{ fontSize: 25, fontWeight: 700, color: "#fff", margin: "4px 0 8px" }}>{session.title}</h1>
        <div style={{ background: "#101010", borderLeft: `3px solid ${ACCENT}`, borderRadius: "0 8px 8px 0", padding: "10px 14px", marginBottom: 10, fontSize: 13, color: "#cfcf9a", lineHeight: 1.5 }}>{session.focus}</div>
        <div style={{ fontSize: 12, color: BLUE, marginBottom: 16, fontFamily: MONO }}>⌚ start a "{session.watch}" workout on your Watch</div>

        {session.blocks.map((block, bi) => (
          <div key={bi} style={{ border: block.warmup ? "1px dashed #2e2e2e" : "1px solid #1f1f1f", borderRadius: 14, padding: 18, marginBottom: 14, background: block.warmup ? "#0d0d0d" : "#111" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: "#fff", lineHeight: 1.3 }}>{block.name}</div>
              {block.est ? <span style={{ fontFamily: MONO, fontSize: 11, color: "#666", whiteSpace: "nowrap" }}>{block.est}m</span> : null}
            </div>
            {block.note && <div style={{ fontSize: 12, color: "#888", marginTop: 4, lineHeight: 1.4 }}>{block.note}</div>}
            {block.rounds && <div style={{ display: "inline-block", marginTop: 10, fontFamily: MONO, fontSize: 11, color: ACCENT, border: `1px solid ${ACCENT}33`, borderRadius: 6, padding: "2px 8px" }}>x {block.rounds} rounds</div>}
            <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 14 }}>
              {block.items.map((item, ii) => {
                const [cue, img] = EX[item.label] || ["", ""];
                const k = `${bi}-${ii}`;
                const rec = itemLog[k] || {};
                const setRec = (patch) => setItemLog((m) => ({ ...m, [k]: { ...m[k], ...patch } }));
                const ph = item.type === "time" ? (item.detail && item.detail.includes("kg") ? "actual weight (kg)" : "note (optional)") : "actual reps / weight";
                return (
                  <div key={ii} style={{ borderTop: ii === 0 ? "none" : "1px solid #1c1c1c", paddingTop: ii === 0 ? 0 : 12 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
                      <span style={{ fontSize: 15, color: "#e5e5e5", fontWeight: 500 }}>{item.label}</span>
                      {item.detail && <span style={{ fontSize: 12, color: "#888", textAlign: "right", fontFamily: MONO }}>{item.detail}</span>}
                    </div>
                    {img ? <ExImg id={img} alt={item.label} /> : null}
                    {cue && <div style={{ fontSize: 12, color: "#9a9a6a", marginTop: 4, lineHeight: 1.4 }}>{cue}</div>}
                    {item.rest && <div style={{ fontSize: 11, color: BLUE, marginTop: 4, fontFamily: MONO }}>⏱ rest {item.rest}</div>}
                    {item.type === "time" && <Timer seconds={item.seconds} />}
                    {item.type === "manual" && <div style={{ marginTop: 4, fontSize: 12, color: "#666", fontStyle: "italic" }}>self-paced, use your phone timer</div>}
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                      <button onClick={() => setRec({ done: rec.done === "complete" ? null : "complete" })} style={pill(rec.done === "complete", GREEN)}>done</button>
                      <button onClick={() => setRec({ done: rec.done === "incomplete" ? null : "incomplete" })} style={pill(rec.done === "incomplete", RED)}>missed</button>
                      <input value={rec.value || ""} onChange={(e) => setRec({ value: e.target.value })} placeholder={ph} style={{ ...inp, flex: 1, minWidth: 120, padding: "7px 10px", fontSize: 12 }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
        <button onClick={() => go("checkin")} style={btn(true)}>Finish</button>
      </div></div>
    );
  }

  // ---------------- CHECK-IN ----------------
  if (screen === "checkin") {
    const Group = ({ q, opts, val, set }) => (
      <div style={{ marginBottom: 22 }}>
        <div style={{ fontSize: 15, fontWeight: 700, color: "#fff", marginBottom: 10 }}>{q}</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {opts.map((o) => (
            <button key={o.v} onClick={() => set(o.v)} style={{ flex: 1, minWidth: 90, padding: "12px 10px", borderRadius: 10, cursor: "pointer", fontSize: 13, fontWeight: 600,
              border: val === o.v ? `1.5px solid ${o.c}` : "1px solid #262626", background: val === o.v ? `${o.c}18` : "#111", color: val === o.v ? o.c : "#aaa" }}>{o.label}</button>
          ))}
        </div>
      </div>
    );
    const ready = feel && niggle;
    const submit = () => {
      const problem = feel === "brutal" || niggle === "tweaked";
      const snapshot = session.blocks.map((b) => ({ name: b.name, items: b.items.map((it) => ({ label: it.label, detail: it.detail || "" })) }));
      save((s) => ({
        ...s,
        deloadNext: problem ? true : session.kind === "train" ? false : s.deloadNext,
        log: [...s.log, { date: today, key: session.key, title: session.title, kind: session.kind, variant: cur.variant, length: cur.length,
          feel, niggle, notes, calories: Number(cals) || 0, actuals: itemLog, blocks: snapshot }].slice(-300),
      }));
      setPick(null); setItemLog({}); setFeel(null); setNiggle(null); setNotes(""); setCals("");
      go("today");
    };
    return (
      <div style={page}>{font}<div style={wrap}>
        <button onClick={() => go("session")} style={{ ...linkBtn, marginBottom: 12 }}>‹ back to the session</button>
        <h2 style={{ fontSize: 26, fontWeight: 700, color: "#fff", margin: "0 0 6px" }}>Done</h2>
        <p style={{ color: "#888", fontSize: 13, marginBottom: 20, lineHeight: 1.5 }}>Quick check-in. This tunes your next session. Your answers stay put if you go back.</p>
        <Group q="How did that feel?" val={feel} set={setFeel} opts={[{ v: "easy", label: "Too easy", c: GREEN }, { v: "right", label: "Just right", c: ACCENT }, { v: "brutal", label: "Brutal", c: RED }]} />
        <Group q="Any niggles?" val={niggle} set={setNiggle} opts={[{ v: "good", label: "All good", c: GREEN }, { v: "tweaked", label: "Tweaked something", c: RED }]} />
        <div style={{ marginBottom: 22 }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: "#fff", marginBottom: 4 }}>Active calories</div>
          <div style={{ fontSize: 12, color: "#777", marginBottom: 10 }}>From your Watch (Active, not Total). Counts toward today and the week.</div>
          <input type="number" inputMode="numeric" value={cals} onChange={(e) => setCals(e.target.value)} placeholder="e.g. 520" style={{ ...inp, width: 140 }} />
        </div>
        <div style={{ marginBottom: 22 }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: "#fff", marginBottom: 4 }}>What worked? What didn't?</div>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} placeholder="optional notes"
            style={{ ...inp, width: "100%", fontFamily: SANS, lineHeight: 1.5, resize: "vertical" }} />
        </div>
        <button disabled={!ready} onClick={submit} style={{ ...btn(ready), background: ready ? ACCENT : "#222", color: ready ? "#0a0a0a" : "#555", cursor: ready ? "pointer" : "not-allowed" }}>Save</button>
        {(feel === "brutal" || niggle === "tweaked") && <p style={{ textAlign: "center", color: AMBER, fontSize: 12, marginTop: 14 }}>Your next session will back off: one less set everywhere.</p>}
      </div></div>
    );
  }

  // ---------------- PROGRESS ----------------
  if (screen === "progress") {
    const last = st.tests.slice(-1)[0];
    const score = last ? Object.values(last.results).filter(Boolean).length : null;
    const feelC = { easy: GREEN, right: ACCENT, brutal: RED };
    const weeks = [0, 1, 2, 3].map((i) => {
      const d = parseDate(ws); d.setDate(d.getDate() - 7 * i); const from = localDate(d); const to = new Date(d); to.setDate(to.getDate() + 7);
      return { from, total: st.log.filter((l) => l.date >= from && l.date < localDate(to)).reduce((a, l) => a + (Number(l.calories) || 0), 0) };
    }).reverse();
    return (
      <div style={page}>{font}<div style={wrap}>
        <h2 style={{ fontSize: 26, fontWeight: 700, color: "#fff", margin: "0 0 16px" }}>Progress</h2>
        <div style={card}>
          <div style={lab}>Weight vs target line</div>
          <div style={{ marginTop: 10 }}><WeightChart weights={st.weights} p={p} /></div>
          <div style={{ fontSize: 12, color: "#888", marginTop: 8, fontFamily: MONO }}>{lostSoFar.toFixed(1)}kg down · {plan.toLose.toFixed(1)}kg to go</div>
        </div>
        <div style={card}>
          <div style={lab}>Weekly burn · last 4 weeks</div>
          {weeks.map((w) => (
            <div key={w.from} style={{ marginTop: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontFamily: MONO, color: "#aaa" }}><span>w/c {w.from}</span><span>{fmtN(w.total)} / {fmtN(plan.weekly)}</span></div>
              <Bar pct={(w.total / plan.weekly) * 100} color={w.total >= plan.weekly ? GREEN : ACCENT} />
            </div>
          ))}
        </div>
        <div style={card}>
          <div style={lab}>10 physical tests</div>
          <div style={{ fontFamily: MONO, fontSize: 24, fontWeight: 700, color: "#fff", marginTop: 8 }}>{score == null ? "not taken yet" : `${score} / 10`}</div>
          {last && <div style={{ fontSize: 12, color: "#888", fontFamily: MONO }}>last taken {last.date}</div>}
          <button onClick={() => { setTestDraft(last ? { ...last.results } : {}); go("tests"); }} style={{ ...btn(false), marginTop: 12 }}>Take the tests (monthly)</button>
        </div>
        <div style={card}>
          <div style={lab}>History · {st.log.length} sessions</div>
          {st.log.length === 0 && <div style={{ fontSize: 13, color: "#777", marginTop: 10 }}>Your sessions will show here.</div>}
          {[...st.log].reverse().slice(0, 20).map((l, i) => (
            <button key={i} onClick={() => { setViewLog(l); go("detail"); }} style={{ display: "flex", justifyContent: "space-between", width: "100%", gap: 10, background: "none", border: "none",
              borderTop: i === 0 ? "none" : "1px solid #1c1c1c", padding: "10px 0", cursor: "pointer", textAlign: "left" }}>
              <span>
                <span style={{ display: "block", fontSize: 13, color: "#ddd", fontWeight: 600, fontFamily: SANS }}>{l.title}</span>
                <span style={{ display: "block", fontSize: 11, color: "#666", fontFamily: MONO }}>{l.date}{l.calories ? ` · ${l.calories} kcal` : ""}{l.niggle === "tweaked" ? " · niggle" : ""} ›</span>
              </span>
              <span style={{ fontSize: 11, fontWeight: 700, color: feelC[l.feel] || "#888", fontFamily: MONO }}>{l.feel}</span>
            </button>
          ))}
        </div>
      </div>{nav}</div>
    );
  }

  // ---------------- HISTORY DETAIL ----------------
  if (screen === "detail" && viewLog) {
    const l = viewLog;
    return (
      <div style={page}>{font}<div style={wrap}>
        <button onClick={() => go("progress")} style={{ ...linkBtn, marginBottom: 14 }}>‹ back to progress</button>
        <h2 style={{ fontSize: 23, fontWeight: 700, color: "#fff", margin: "0 0 6px" }}>{l.title}</h2>
        <p style={{ color: "#888", fontSize: 12, fontFamily: MONO, marginBottom: 16 }}>{l.date} · {l.feel}{l.calories ? ` · ${l.calories} kcal` : ""}{l.niggle === "tweaked" ? " · niggle" : ""}</p>
        {l.notes && <div style={{ ...card, color: "#cfcf9a", fontSize: 13, whiteSpace: "pre-wrap" }}>{l.notes}</div>}
        {(l.blocks || []).map((b, bi) => (
          <div key={bi} style={card}>
            <div style={{ fontSize: 14, fontWeight: 700, color: "#fff", marginBottom: 8 }}>{b.name}</div>
            {b.items.map((it, ii) => {
              const rec = (l.actuals || {})[`${bi}-${ii}`] || {};
              return (
                <div key={ii} style={{ display: "flex", justifyContent: "space-between", gap: 8, padding: "6px 0", borderTop: ii === 0 ? "none" : "1px solid #1c1c1c" }}>
                  <span style={{ fontSize: 13, color: "#ddd" }}>{it.label} <span style={{ color: "#777", fontFamily: MONO, fontSize: 11 }}>{it.detail}</span>
                    {rec.value && <span style={{ display: "block", color: "#9a9a6a", fontFamily: MONO, fontSize: 11 }}>actual: {rec.value}</span>}</span>
                  <span style={{ fontSize: 10, fontFamily: MONO, fontWeight: 700, color: rec.done === "complete" ? GREEN : rec.done === "incomplete" ? RED : "#555" }}>
                    {rec.done === "complete" ? "DONE" : rec.done === "incomplete" ? "MISSED" : "-"}</span>
                </div>
              );
            })}
          </div>
        ))}
      </div></div>
    );
  }

  // ---------------- TESTS ----------------
  if (screen === "tests") {
    const passed = Object.values(testDraft).filter(Boolean).length;
    return (
      <div style={page}>{font}<div style={wrap}>
        <button onClick={() => go("progress")} style={{ ...linkBtn, marginBottom: 14 }}>‹ back to progress</button>
        <h2 style={{ fontSize: 24, fontWeight: 700, color: "#fff", margin: "0 0 4px" }}>10 physical tests</h2>
        <p style={{ color: "#888", fontSize: 13, marginBottom: 16, lineHeight: 1.5 }}>From your saves. Take them once a month, tick the ones you pass. Spread them over a few days, never all in one go.</p>
        <div style={card}>
          {TESTS.map((t, i) => (
            <button key={i} onClick={() => setTestDraft((d) => ({ ...d, [i]: !d[i] }))} style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", background: "none", border: "none",
              borderTop: i === 0 ? "none" : "1px solid #1c1c1c", padding: "11px 0", cursor: "pointer", textAlign: "left" }}>
              <span style={{ width: 24, height: 24, borderRadius: 7, border: testDraft[i] ? "none" : "1.5px solid #333", background: testDraft[i] ? GREEN : "transparent", color: "#0a0a0a", fontWeight: 800, fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{testDraft[i] ? "✓" : ""}</span>
              <span style={{ fontSize: 14, color: "#e5e5e5", fontFamily: SANS }}>{i + 1}. {t}</span>
            </button>
          ))}
        </div>
        <button onClick={() => { save((s) => ({ ...s, tests: [...s.tests, { date: today, results: testDraft }] })); go("progress"); }} style={btn(true)}>Save · {passed} / 10</button>
      </div></div>
    );
  }

  // ---------------- FOOD ----------------
  if (screen === "food") {
    return (
      <div style={page}>{font}<div style={wrap}>
        <h2 style={{ fontSize: 26, fontWeight: 700, color: "#fff", margin: "0 0 16px" }}>Food</h2>
        <div style={card}>
          <div style={lab}>Your daily numbers</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 10 }}>
            <div><div style={{ fontSize: 12, color: "#888" }}>Eat</div><div style={{ fontFamily: MONO, fontSize: 22, fontWeight: 700, color: "#fff" }}>~{fmtN(plan.eat)}</div><div style={{ fontSize: 11, color: "#666", fontFamily: MONO }}>kcal a day</div></div>
            <div><div style={{ fontSize: 12, color: "#888" }}>Protein</div><div style={{ fontFamily: MONO, fontSize: 22, fontWeight: 700, color: ACCENT }}>{plan.protein}g+</div><div style={{ fontSize: 11, color: "#666", fontFamily: MONO }}>a day</div></div>
          </div>
          <div style={{ fontSize: 12, color: "#888", marginTop: 12, lineHeight: 1.5 }}>
            Built for {plan.toLose.toFixed(1)}kg in {plan.daysLeft} days: a {fmtN(plan.deficit)} kcal daily gap from food and training together. Never below your resting burn ({fmtN(plan.bmr)} kcal).
            {plan.capped && <span style={{ color: AMBER }}> Your timeline needs more than a 1,000 kcal daily gap, so the target is capped for safety: move the target date in Settings.</span>}
          </div>
        </div>
        <div style={card}>
          <div style={lab}>Food rules from your saves</div>
          {FOOD_RULES.map((t, i) => <div key={i} style={{ fontSize: 13, color: "#cfcf9a", lineHeight: 1.45, padding: "6px 0 6px 16px", position: "relative" }}><span style={{ position: "absolute", left: 0, color: ACCENT }}>·</span>{t}</div>)}
        </div>
        <div style={card}>
          <div style={lab}>Meal ideas you saved</div>
          {MEALS.map(([n, d, who], i) => (
            <div key={i} style={{ padding: "10px 0", borderTop: i === 0 ? "none" : "1px solid #1c1c1c" }}>
              <div style={{ fontSize: 14, color: "#e5e5e5" }}>{n}</div>
              <div style={{ fontSize: 11, color: "#777", fontFamily: MONO }}>{d} · {who}</div>
            </div>
          ))}
          <div style={{ fontSize: 11, color: "#666", marginTop: 10 }}>Full recipes are in the original posts in your Instagram saves.</div>
        </div>
      </div>{nav}</div>
    );
  }

  // ---------------- SETTINGS ----------------
  const setP = (patch) => save((s) => ({ ...s, profile: { ...s.profile, ...patch } }));
  const num = (v) => (v === "" ? null : Number(v));
  const field = (label, el) => (
    <div style={{ padding: "10px 0", borderTop: "1px solid #1c1c1c", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
      <span style={{ fontSize: 14, color: "#ddd" }}>{label}</span>{el}
    </div>
  );
  const ftIn = `${Math.floor(p.heightCm / 30.48)}ft ${Math.round((p.heightCm / 2.54) % 12)}in`;
  return (
    <div style={page}>{font}<div style={wrap}>
      <h2 style={{ fontSize: 26, fontWeight: 700, color: "#fff", margin: "0 0 16px" }}>Settings</h2>
      <div style={card}>
        <div style={lab}>You</div>
        {field("Age", <input type="number" inputMode="numeric" value={p.age ?? ""} onChange={(e) => setP({ age: num(e.target.value) })} placeholder="add age" style={{ ...inp, width: 110 }} />)}
        {field(`Height (${ftIn})`, <input type="number" inputMode="numeric" value={p.heightCm} onChange={(e) => setP({ heightCm: num(e.target.value) || 175 })} style={{ ...inp, width: 110 }} />)}
        {field("Sex", <div style={{ display: "flex", gap: 6 }}>{["male", "female"].map((x) => <button key={x} onClick={() => setP({ sex: x })} style={chip(p.sex === x)}>{x}</button>)}</div>)}
      </div>
      <div style={card}>
        <div style={lab}>Goal</div>
        {field("Start weight (kg)", <input type="number" inputMode="decimal" value={p.startWeight} onChange={(e) => setP({ startWeight: num(e.target.value) || 87 })} style={{ ...inp, width: 110 }} />)}
        {field("Goal weight (kg)", <input type="number" inputMode="decimal" value={p.goalWeight} onChange={(e) => setP({ goalWeight: num(e.target.value) || 77 })} style={{ ...inp, width: 110 }} />)}
        {field("Start date", <input type="date" value={p.startDate} onChange={(e) => e.target.value && setP({ startDate: e.target.value })} style={{ ...inp, width: 160 }} />)}
        {field("Target date", <input type="date" value={p.targetDate} onChange={(e) => e.target.value && setP({ targetDate: e.target.value })} style={{ ...inp, width: 160 }} />)}
        {field("Default session", <div style={{ display: "flex", gap: 6 }}>{[45, 60].map((m) => <button key={m} onClick={() => setP({ length: m })} style={chip((p.length || 60) === m)}>{m} min</button>)}</div>)}
      </div>
      <div style={card}>
        <div style={lab}>Your numbers</div>
        <div style={{ fontSize: 13, color: "#aaa", lineHeight: 1.7, marginTop: 8, fontFamily: MONO }}>
          resting burn {fmtN(plan.bmr)} kcal<br />eat ~{fmtN(plan.eat)} kcal · {plan.protein}g protein<br />
          burn {plan.burnTrain} (training) / {plan.burnRecover} (recovery) Active kcal<br />weekly burn target {fmtN(plan.weekly)} kcal
        </div>
      </div>
      <div style={card}>
        <div style={lab}>Reset</div>
        <div style={{ fontSize: 12, color: "#777", margin: "8px 0 12px" }}>Clears all sessions, weights, habits and tests on this phone.</div>
        {!confirmReset
          ? <button onClick={() => setConfirmReset(true)} style={btn(false)}>Reset everything</button>
          : <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => { save(freshState()); setConfirmReset(false); go("today"); }} style={{ ...btn(false), borderColor: RED, color: RED }}>Yes, clear it all</button>
              <button onClick={() => setConfirmReset(false)} style={btn(false)}>Cancel</button>
            </div>}
      </div>
    </div>{nav}</div>
  );
}
