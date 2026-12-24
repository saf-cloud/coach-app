import React, { useState, useEffect, useRef, useCallback } from "react";

// ============================================================
//  COACH v5: your structured personal trainer
//  • Press Start: it runs the whole session, talks you through it,
//    counts the rest and shows what's next. The only button is Pause.
//  • Every move that came from your saved reels links to that reel,
//    with the second the move starts. Photos are stored in the app.
//  • Works with no signal once it has loaded once (public/sw.js).
//  • Reels Saf saves to his phone can be added once (kept on the phone only)
//    and then just that move's seconds play in the workout card.
//  • Strong core, athletic, mobile, cutting 87kg to 77kg.
// ============================================================

const KEY = "coach-v4"; // same storage as v4 so nothing logged is lost

// ---------- look ----------
const C = {
  bg: "#F4F3EF", card: "#FFFFFF", ink: "#16181D", sub: "#6B6F76", faint: "#9A9DA3", line: "#E8E6E0",
  work: "#FF5A1F", rest: "#0E9F6E", ready: "#4F46E5", recover: "#0E9F6E", amber: "#B45309", red: "#DC2626", soft: "#FFF1EB",
};
const FONT = "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Inter', 'Segoe UI', system-ui, sans-serif";

// ---------- storage + dates (phone's local time) ----------
const storage = {
  get(k) { try { const v = localStorage.getItem(k); return v == null ? null : JSON.parse(v); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } },
};
const localDate = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const parseDate = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const daysBetween = (a, b) => Math.round((parseDate(b) - parseDate(a)) / 86400000);
const addMonths = (s, n) => { const d = parseDate(s); d.setMonth(d.getMonth() + n); return localDate(d); };
const addDays = (s, n) => { const d = parseDate(s); d.setDate(d.getDate() + n); return localDate(d); };
const weekStartOf = (s) => { const d = parseDate(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return localDate(d); };
const prettyDate = (s) => parseDate(s).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });
const shortDate = (s) => parseDate(s).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
const clock = (s) => { s = Math.max(0, Math.ceil(s)); const m = Math.floor(s / 60), r = s % 60; return `${m}:${String(r).padStart(2, "0")}`; };
const fmtN = (x) => Math.round(x).toLocaleString();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ============================================================
//  YOUR SAVED REELS (the support videos)
// ============================================================
const REELS = {
  plyo10: ["reel", "DeclWEUS3yh", "dimitrivalentin__", "10 plyometric drills"],
  twitchy: ["reel", "DfGhbNTqE2A", "dimitrivalentin__", "How to get twitchy"],
  hipsD: ["reel", "De2GbKxK2wM", "dimitrivalentin__", "5 exercises for stronger hips"],
  hipsS: ["reel", "DfJ1NddgA8H", "saberbefit", "5-minute hip routine"],
  hipAnkle: ["reel", "Da5kVx2hLXS", "letros.fit", "Hip and ankle routine"],
  hips6: ["reel", "DgaPRA_uOsf", "x_tarasov", "6 moves that keep the hips open"],
  ballCore: ["reel", "De5WPHtxZfn", "paul.melcer", "Gym ball core"],
  kbCore: ["reel", "DhBoDzuT0mc", "_fit_flex", "4 kettlebell core moves"],
  compress: ["reel", "DgJHokZNXm1", "siimaooo", "Gymnast-style core"],
  explosive: ["reel", "DhE7nyDygSM", "ballwit_nana", "Explosive exercises"],
  medball: ["reel", "DhEjwSmK987", "mattpetrillofitness", "Med-ball throws"],
  plyoEase: ["reel", "DhEFGHmx12_", "elimak__", "Making plyos look effortless"],
  athlete5: ["p", "DgN9BFyEZpG", "elimak__", "5 exercises for athletes"],
  plyoStart: ["reel", "DduCxDqom66", "leepfit", "New to plyometrics"],
  kb250: ["reel", "DbbWGz9TicX", "antwanrarcus", "250 reps, 1 kettlebell"],
  kb20: ["reel", "DcRq55PxstW", "mhdroshan_", "20-minute kettlebell circuit"],
  chair: ["reel", "DczG0HMgDhW", "szeszefertitta", "Captain's chair abs"],
  hang: ["reel", "DczKJNXshjj", "hybridhawker", "Daily dead hang"],
  back: ["reel", "DfGNqGioiI2", "alexanderstretches", "Lower back reset"],
  mobMon: ["reel", "DesgNLmuAZJ", "maliah.utley", "Mobility Monday"],
  daily30: ["reel", "DctiLYaPki5", "lukamoves_", "30 reps daily"],
  pushups: ["reel", "De1eQYAPNY_", "coach.bluee", "Push-up variations"],
  strongCore: ["reel", "Db43eoTOBhf", "bossyourgame", "Strong core, 2 sets daily"],
  tests: ["p", "DcW3nyxE7cP", "danielridgley", "10 physical tests"],
  combo60: ["reel", "Dg5J91sJXu3", "russ_b1", "60-rep combo"],
  legDay: ["reel", "DgHuakyux25", "stepxplosion", "Explosive leg day"],
};
const reelUrl = (k) => `https://www.instagram.com/${REELS[k][0]}/${REELS[k][1]}/`;
const youtube = (name) => `https://www.youtube.com/results?search_query=${encodeURIComponent(`${name} exercise how to`)}`;

// ============================================================
//  EXERCISES: [how to do it, photo (free-exercise-db) or "", reel key or "", second the move starts in that reel]
// ============================================================
const EXDB = "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/";
const EX = {
  // warm-up + mobility
  "Skip rope": ["Light bounce on the balls of the feet, elbows in, turn the rope from the wrists.", "Rope_Jumping", ""],
  "Cossack shift": ["Wide stance. Shift side to side into a deep side lunge, the other leg straight, toes up.", "", "hipsD", 4],
  "Single-leg hip flexor rockback": ["Hands down, one knee forward. Rock back and forth to open the front of the hip.", "", "hipsS", 7],
  "World's greatest stretch": ["Big lunge, elbow down to the inside of the front foot, then rotate and reach that arm to the sky.", "Worlds_Greatest_Stretch", "hipsS", 11],
  "90/90 hip switch with leg extension": ["Sit with both knees bent at 90 degrees. Switch the knees side to side, then kick the back leg out long.", "", "hipsS", 15],
  "90/90 hip reach": ["Sit in the 90/90 position, tall chest, and reach forward over the front shin.", "", "hipsS", 19],
  "Couch stretch": ["Back knee against a wall or bench, squeeze the glute, stay tall. Opens the front of the hip.", "", "hipAnkle", 40],
  "90/90 hip rotations": ["Sitting, rotate both knees side to side without using your hands. Slow.", "", "hipAnkle", 9],
  "Hip circles": ["Hold a wall, lift one knee and draw the biggest slow circle you can with it. Rest of the body still.", "", "hipAnkle", 24],
  "Squat-to-stand": ["Hold your toes, sink into a deep squat, then straighten the legs keeping hold. Repeat.", "", "hipAnkle", 37],
  "Knee-to-wall ankle rocks": ["Foot a few inches from a wall, drive the knee to the wall, heel stays down.", "", "hipAnkle", 0],
  "Figure 4": ["Lying, ankle over the opposite knee. Pull the legs in to stretch the glute.", "Ankle_On_The_Knee", "hipsD", 28],
  "Hurdler stretch": ["Sit, one leg straight, the other folded. Fold forward over the straight leg with a flat back.", "Seated_Floor_Hamstring_Stretch", "hipsD", 22],
  "Deep squat knee taps": ["In a deep squat, tap one knee toward the floor, then the other. Heels down.", "", "mobMon", 8],
  "Inchworm": ["Fold, walk the hands out to a plank, walk the feet in. Legs as straight as you can.", "Inchworm", ""],
  // jumps (plyometrics = short, explosive jumps)
  "Pogo hops": ["Small fast bounces on the balls of the feet, like a pogo stick. Stiff ankles, hardly bend the knees.", "", "plyoStart", 2],
  "Squat jump": ["Quarter squat, jump as tall as you can, land soft and quiet, hold the landing 2 seconds.", "Freehand_Jump_Squat", ""],
  "Box jump": ["Swing the arms, jump up onto the box, land soft in a quarter squat. Always step down.", "Front_Box_Jump", "plyo10", 8],
  "Broad jump": ["Load the hips, swing the arms, jump forward as far as you can and stick the landing.", "Standing_Long_Jump", ""],
  "Explosive plate hops": ["Fast two-footed hops over a weight plate. Off the ground as quickly as you can.", "", "athlete5", "slide 2"],
  "Seated box jump": ["Sit on a box, feet planted, explode up and forward and stick the landing.", "Dumbbell_Seated_Box_Jump", "plyo10", 28],
  "Split squat jumps": ["From a lunge, jump and switch legs in the air. Land soft, stay tall.", "Split_Jump", "combo60", 15],
  "Lateral line hops": ["Two-footed hops side to side over a line. Quick and light.", "Lateral_Cone_Hops", "plyoStart", 7],
  "Tuck jumps": ["Jump straight up, knees to the chest, land quiet, go again.", "Knee_Tuck_Jump", ""],
  "Repeated broad jumps": ["Three broad jumps back to back. Land, rebound, go.", "Standing_Long_Jump", ""],
  "Step-up jumps": ["One foot on a box, drive up hard and jump off it, land back on the box, step down.", "", "plyoEase", 3],
  "Skater bounds": ["Leap sideways off one leg like a speed skater, land on the other and hold 1 second.", "Lateral_Bound", "plyoEase", 0],
  "Lateral split squat jumps": ["Side-on lunge, jump and switch sides, land soft and balanced.", "", "athlete5", "slide 3"],
  "Single-leg hops": ["Hop forward on one leg, land soft on the same leg, knee over the toes.", "Single-Leg_Hop_Progression", "plyoStart", 4],
  "Side-to-side box shuffle": ["One foot on a low box, shuffle across it side to side with fast feet.", "Side_to_Side_Box_Shuffle", ""],
  "Bulgarian split squat jumps": ["Back foot on a bench, drop into the split squat and jump up off the front leg.", "", "athlete5", "slide 5"],
  "Hurdle hops": ["Two-footed hops over low hurdles. As little time on the ground as possible.", "Hurdle_Hops", ""],
  "Explosive press-ups": ["Lower under control, push so hard the hands leave the floor. Land soft.", "Plyo_Push-up", "pushups", 0],
  "Med-ball chest pass": ["Throw the ball hard from your chest into a wall, catch, repeat. Fast hands.", "Medicine_Ball_Chest_Pass", ""],
  "Med-ball overhead slam": ["Reach tall, slam the ball into the floor with everything. Pick up, repeat.", "Overhead_Slam", ""],
  "Med-ball scoop toss": ["Side-on to a wall, scoop from the hip and throw hard. Power from the hips.", "Medicine_Ball_Scoop_Throw", "medball", 0],
  "Med-ball rotational throw": ["Side-on to a wall, turn from the hips and throw. Catch and repeat.", "Medicine_Ball_Scoop_Throw", "medball", 11],
  // strength
  "Goblet squat": ["Hold the kettlebell at your chest, elbows inside the knees, sit deep, chest tall.", "Goblet_Squat", "kb20", 6],
  "Single-leg RDL": ["Balance on one leg, flat back, tip forward from the hip while the free leg reaches back. Feel the hamstring.", "Kettlebell_One-Legged_Deadlift", ""],
  "Bulgarian split squat": ["Back foot up on a bench, drop straight down, torso tall, drive up through the front heel.", "Split_Squat_with_Dumbbells", "legDay", 23],
  "KB sumo deadlift": ["Wide stance, kettlebell between the feet, flat back, stand up tall.", "", ""],
  "Reverse lunge and press": ["Step back into a lunge, press the kettlebell overhead at the bottom, stand up.", "", "explosive", 23],
  "Cossack squat": ["Wide stance, sit deep into one leg, the other leg straight with toes up.", "", "hipsD", 4],
  "Explosive box squat": ["Hold a weight at the chest, sit back onto a box, pause, then drive up as fast as you can.", "Dumbbell_Squat_To_A_Bench", "explosive", 40],
  "Step-up with knee drive": ["Step up onto a box and drive the other knee high. Control the step down.", "Step-up_with_Knee_Raise", ""],
  "Copenhagen plank": ["Side plank with the top leg resting on a bench. Lift the hips and hold. Works the inner thigh.", "", ""],
  "Pull-ups": ["Palms away, start from a dead hang, chin over the bar, no swinging.", "Pullups", ""],
  "Chin-ups": ["Palms facing you, shoulder width, chest to the bar, lower slowly.", "Chin-Up", ""],
  "Dips": ["Slight forward lean, lower to about 90 degrees at the elbow, press up. Shoulders down.", "Dips_-_Triceps_Version", ""],
  "KB push press": ["Kettlebell at the shoulder, small dip of the knees, drive it overhead and lock out.", "One-Arm_Kettlebell_Push_Press", ""],
  "Renegade row": ["Plank on two kettlebells, row one to the hip without the hips twisting.", "Alternating_Renegade_Row", ""],
  "Pike push-ups": ["Hips high in an upside-down V, lower the head between the hands. Shoulder strength.", "", ""],
  "Tempo push-ups": ["3 seconds down, chest to the floor, push up fast. Body in one line.", "Pushups", "pushups", 0],
  "KB clean and press": ["Swing the kettlebell up to the shoulder, then press it overhead. Reset each rep.", "One-Arm_Kettlebell_Clean_and_Jerk", ""],
  "Dead hang": ["Hang from the bar, shoulders slightly engaged, breathe. Grip, spine and shoulders.", "", "hang"],
  "Lateral lunge": ["Hold a weight at the chest, big step to the side, sit into that hip, push back to the middle.", "", "hipsD", 10],
  "KB windmill": ["Kettlebell locked out overhead, eyes on it, tip sideways reaching the other hand down to the floor.", "Kettlebell_Windmill", ""],
  "Pallof press": ["Band or cable side-on at chest height. Press it straight out, hold 2 seconds, don't let it twist you.", "Pallof_Press", ""],
  "KB around the worlds": ["Pass the kettlebell around your waist hand to hand. Hips still, core tight.", "", "kb250", 13],
  "Turkish get-up": ["Lying with the kettlebell locked out above you, stand up step by step, then reverse it. Slow.", "Kettlebell_Turkish_Get-Up_Lunge_style", ""],
  "Lateral med-ball swings": ["Swing the ball side to side from hip to hip. Rotation from the core.", "", "explosive", 32],
  // kettlebell cardio
  "KB swings": ["Hinge at the hips, snap them forward, float the kettlebell to chest height. Arms are just hooks.", "One-Arm_Kettlebell_Swings", "kb250", 19],
  "KB halos": ["Circle the kettlebell around your head, close to the skull. Ribs down.", "", "kb250", 9],
  "KB squeeze press": ["Squeeze the kettlebell between your palms at the chest and press it straight out.", "", "kb250", 24],
  "Reverse lunge": ["Step back, back knee toward the floor, drive up through the front heel.", "Dumbbell_Rear_Lunge", "kb20", 8],
  "Push-up + mountain climbers": ["One push-up, then 4 fast mountain climbers. Repeat.", "Mountain_Climbers", "kb20", 10],
  "KB RDL": ["Kettlebell in one hand, balance on the opposite leg, hinge forward with a flat back, then stand tall. Swap legs half way.", "Kettlebell_One-Legged_Deadlift", "kb20", 14],
  "Farmer's carry": ["Heavy weight in each hand, walk tall, no leaning. Grip and core.", "Farmers_Walk", ""],
  // running
  "A-skips": ["Skip with a high knee drive and a fast foot strike under the hip. Punchy arms.", "Fast_Skipping", ""],
  "High knees": ["Run on the spot or over 20m bringing the knees up high. Stay on the balls of the feet.", "", ""],
  "Carioca": ["Run sideways crossing the feet in front and behind. Loose hips.", "Carioca_Quick_Step", ""],
  "Sprint": ["Fast but relaxed. Drive the arms, tall posture.", "Wind_Sprints", ""],
  "Walk back": ["Walk and get your breath back.", "", ""],
  "1km run": ["Even pace, no walking. Learn what 6 minutes per km feels like.", "Running_Treadmill", ""],
  "Strides": ["Build smoothly up to fast over 100m, then walk back.", "Wind_Sprints", ""],
  "Easy jog": ["Chatty pace. Shake the legs out.", "Jogging_Treadmill", ""],
  // core
  "Front plank": ["Forearms down, straight line head to heel, weight plate on your back. Brace hard, don't sag.", "Plank", ""],
  "Side plank": ["On one forearm, stack shoulders and hips, lift high, weight resting on the top hip.", "Side_Bridge", ""],
  "Dead bug": ["On your back, arms up, knees bent. Lower the opposite arm and leg slowly, lower back glued to the floor.", "Dead_Bug", ""],
  "Hanging knee raise": ["Hang from a bar or captain's chair. No swing: pull the knees to the chest with the abs, lower slowly.", "Hanging_Leg_Raise", "chair", 8],
  "Stability ball pikes": ["Feet on the gym ball in a plank, lift the hips high into a V, roll back to the plank.", "", "ballCore", 6],
  "Body saw": ["Forearms on the gym ball in a plank, rock forward and back from the shoulders. Body rigid.", "", "ballCore", 26],
  "Stir the pot": ["Forearms on the gym ball in a plank, draw small circles each way. Hips still.", "", "ballCore", 21],
  "Ball plank knee raises": ["Feet on the gym ball in a plank, pull one knee to the chest at a time.", "Exercise_Ball_Pull-In", "ballCore", 31],
  "Dead bug ball pass": ["Dead bug, passing the gym ball from your hands to your knees and back.", "", "ballCore", 48],
  "KB rotational plank": ["High plank next to a kettlebell, rotate and press it to the sky, back down, switch.", "", "kbCore", 0],
  "KB around-the-world plank": ["High plank, drag the kettlebell in a circle under and around you. Hips still.", "", "kbCore", 4],
  "KB plank drag": ["High plank, reach under and drag the kettlebell across to the other side. Hips don't rock.", "", "kbCore", 8],
  "Seated compression leg lifts": ["Sit tall, legs straight, hands by the hips. Lift both heels off the floor and hold briefly.", "", "compress", 7],
  "V-sit hold": ["Balance on your bum with the legs and chest up in a V shape. Long spine.", "", "compress", 0],
  "Hanging knee raise around the worlds": ["Hanging, bring the knees up and round in a circle side to side.", "Hanging_Leg_Raise", "chair", 20],
  "Hollow hold": ["On your back, lower back pressed flat, arms and legs long and just off the floor.", "", ""],
  "Bear plank hold": ["On hands and toes, knees an inch off the floor, back flat. Breathe.", "", "strongCore"],
  // finishers
  "Row 500m": ["Legs, then back, then arms. Hard but steady.", "Rowing_Stationary", ""],
  "Med-ball slams": ["Big slams, full effort for the work window.", "Overhead_Slam", ""],
  "Bike sprint": ["All-out on the bike.", "Bicycling_Stationary", ""],
  "Easy pedal": ["Easy spin, get your breath back.", "Bicycling_Stationary", ""],
  // recovery
  "Forward fold to deep squat": ["Fold forward, then sink into a deep squat. Flow slowly between the two.", "", "mobMon", 2],
  "Tactical frog": ["On all fours with the knees wide, rock the hips back and forward. Inner thighs and hips.", "", "mobMon", 13],
  "Elevated single-leg lifts": ["Sit with one heel on a block, lift that straight leg off it. Active hamstring.", "", "mobMon", 17],
  "Cossack to hip rotations": ["Side lunge, then turn the hip open and closed before switching.", "", "mobMon", 28],
  "Bird dog": ["On all fours, reach the opposite arm and leg out long, hold 2 seconds, switch. Hips level.", "", ""],
  "Foam roll": ["Slow rolling: legs, glutes, upper back. Pause on tight spots.", "Hamstring-SMR", "mobMon", 44],
  "Seated straddle reach": ["Legs wide, sit tall, walk the hands forward. Breathe into it.", "The_Straddle", "hips6", 5],
  "90/90 hip switches": ["Sitting in 90/90, switch the knees side to side, slow.", "", "hips6", 9],
  "Cossack reach": ["Side lunge, reach toward the foot of the straight leg.", "", "hips6", 27],
  "Frog hold": ["Deep wide squat, hands on the floor, elbows pushing the knees out.", "", "hips6", 33],
  "Standing knee raise hold": ["Stand tall, lift one knee high and hold. Balance and hip flexors.", "", "hips6", 38],
  "Leg swings": ["Hold a wall, swing one leg front to back, then side to side.", "", "hips6", 46],
  "Roller squeeze leg lifts": ["Lying, squeeze a foam roller between the knees, lift the legs slowly.", "", "back", 0],
  "Roller squeeze rock backs": ["Squeeze the roller between the knees, rock the knees toward the chest.", "", "back", 3],
  "Scorpion cross-overs": ["Face down, swing one heel across toward the opposite hand. Slow.", "", "back", 8],
  "Bear hover rock backs": ["Bear hold, rock the hips back toward the heels and forward again.", "", "back", 18],
  // from the 60-rep combo (@russ_b1) and the explosive leg day (@stepxplosion)
  "Squat with oblique twist": ["Bodyweight squat. As you stand, twist and drive one elbow toward the opposite knee. Alternate sides.", "", "combo60", 2],
  "Squat thrust with jump": ["Hands down, jump the feet back to a plank, jump them back in, then jump up tall. A burpee without the push-up.", "", "combo60", 24],
  "Mountain climbers": ["High plank, drive the knees to the chest one at a time, fast. Hips stay level.", "Mountain_Climbers", "combo60", 44],
  "Push-ups": ["Hands under the shoulders, body in one straight line, chest to the floor, push up.", "Pushups", "combo60", 51],
  "Tyson push-ups": ["A push-up where you dip the head and shoulders to one side, then the other, like slipping a punch.", "", "combo60", 60],
  "Kneeling jump": ["Kneel tall, swing the arms and snap the hips to jump up onto your feet in a squat. Stick the landing.", "", "legDay", 57],
  "Balance-pad landing stick": ["Hop off one foot and land on the other on a balance pad. Freeze for 2 seconds, knee over the toes. Hop back.", "", "legDay", 33],
  "Hindu push-ups": ["From an upside-down V, swoop the chest down and through, then push back.", "", "daily30"],
};

// where each move starts inside its reel: EX[name][3] = seconds, or "slide N" for carousel posts
const atLabel = (name) => {
  const a = (EX[name] || [])[3];
  if (a == null || a === "" || a === 0) return "";
  return typeof a === "number" ? `${Math.floor(a / 60)}:${String(a % 60).padStart(2, "0")}` : a;
};
// every photo is stored inside the app (public/exercises) so it shows with no signal
const PHOTOS = [...new Set(Object.values(EX).map((e) => e[1]).filter(Boolean))];
const photoSrc = (img) => `/exercises/${img}.jpg`;
const OFFLINE_CACHE = "coach-offline-v1"; // must match public/sw.js
function useOnline() {
  const [on, setOn] = useState(typeof navigator === "undefined" ? true : navigator.onLine);
  useEffect(() => {
    const a = () => setOn(true), b = () => setOn(false);
    window.addEventListener("online", a); window.addEventListener("offline", b);
    return () => { window.removeEventListener("online", a); window.removeEventListener("offline", b); };
  }, []);
  return on;
}

// ---------- your own copies of your saved reels ----------
// Saf saves a reel to his phone, adds it once in the app, and it is kept ONLY on this phone
// (IndexedDB, never uploaded). The app then plays just that move's few seconds, on a loop.
// exact seconds of each move inside Saf's own saved copy of the reel (checked frame by frame, 24 Dec 2026)
const CLIPS = {
  "Stability ball pikes": [6, 14],
  "Stir the pot": [21, 26],
  "Body saw": [26, 31],
  "Ball plank knee raises": [31, 37],
  "Dead bug ball pass": [48, 55],
  "Cossack squat": [4, 10],
  "Cossack shift": [4, 10],
  "Lateral lunge": [10, 15],
  "Hurdler stretch": [22, 28],
  "Figure 4": [28, 34],
  "Single-leg hip flexor rockback": [7, 11],
  "World's greatest stretch": [11, 15],
  "90/90 hip switch with leg extension": [15, 19],
  "90/90 hip reach": [19, 22],
  "Seated straddle reach": [5, 9],
  "90/90 hip switches": [9, 18],
  "Cossack reach": [27, 33],
  "Frog hold": [33, 38],
  "Standing knee raise hold": [38, 45],
  "Leg swings": [46, 56],
  "KB rotational plank": [0, 4],
  "KB around-the-world plank": [4, 8],
  "KB plank drag": [8, 15.5],
  "Pogo hops": [2, 4],
  "Single-leg hops": [4, 7],
  "Lateral line hops": [7, 10],
  "Step-up jumps": [3, 7],
  "Skater bounds": [0, 3],
  "Box jump": [8, 11],
  "Seated box jump": [28, 32],
  "Roller squeeze leg lifts": [0, 3],
  "Roller squeeze rock backs": [3, 8],
  "Scorpion cross-overs": [8, 15],
  "Bear hover rock backs": [18, 21],
  "Explosive press-ups": [0, 10],
  "Tempo push-ups": [0, 10],
  "Squat with oblique twist": [2, 15],
  "Split squat jumps": [15, 24],
  "Squat thrust with jump": [24, 34],
  "Mountain climbers": [44, 51],
  "Push-ups": [51, 60],
  "Tyson push-ups": [60, 70],
  "V-sit hold": [0, 7],
  "Seated compression leg lifts": [7, 17],
  "Reverse lunge and press": [23, 28],
  "Lateral med-ball swings": [32, 35],
  "Explosive box squat": [40, 44],
  "Bulgarian split squat": [23, 30],
  "Balance-pad landing stick": [33, 40],
  "Kneeling jump": [57, 63],
  "Explosive plate hops": [0, 3.8],
  "Lateral split squat jumps": [3.8, 10.5],
  "Bulgarian split squat jumps": [21.8, 29.8],
  "Forward fold to deep squat": [2, 8],
  "Deep squat knee taps": [8, 13],
  "Tactical frog": [13, 17],
  "Elevated single-leg lifts": [17, 22],
  "Cossack to hip rotations": [28, 37],
  "Foam roll": [44, 49.8],
  "Knee-to-wall ankle rocks": [0, 6],
  "Hip circles": [24, 32],
  "Squat-to-stand": [37, 40],
  "Couch stretch": [40, 49],
  "KB halos": [9, 13],
  "KB around the worlds": [13, 19],
  "KB swings": [19, 24],
  "KB squeeze press": [24, 29],
  "Goblet squat": [6, 8],
  "Reverse lunge": [8, 10],
  "Push-up + mountain climbers": [10, 14],
  "KB RDL": [14, 17],
};
const canVideo = (k) => !!(k && REELS[k] && (REELS[k][0] === "reel" || Object.keys(CLIPS).some((n) => EX[n] && EX[n][2] === k)));
const VIDEO_REELS = [...new Set(Object.values(EX).map((e) => e[2]).filter(canVideo))];
const movesInReel = (k) => Object.keys(EX).filter((n) => EX[n][2] === k);
const vidDB = () => new Promise((res, rej) => {
  const r = indexedDB.open("coach-videos", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("reels");
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
});
const vidTx = async (mode, fn) => { const db = await vidDB(); return new Promise((res, rej) => { const t = db.transaction("reels", mode); const out = fn(t.objectStore("reels")); t.oncomplete = () => res(out && out.result); t.onerror = () => rej(t.error); }); };
const videoStore = {
  get: (k) => vidTx("readonly", (st) => st.get(k)).catch(() => null),
  put: (k, blob) => vidTx("readwrite", (st) => st.put(blob, k)),
  del: (k) => vidTx("readwrite", (st) => st.delete(k)),
  keys: () => vidTx("readonly", (st) => st.getAllKeys()).catch(() => []),
};
const videoURLs = {}; // reel key -> object URL, so each video is read once
const videoListeners = new Set();
const videoChanged = () => videoListeners.forEach((f) => f());
function useReelVideo(k) {
  const [url, setUrl] = useState(k ? videoURLs[k] || null : null);
  useEffect(() => {
    let live = true;
    const load = () => {
      if (!k) { setUrl(null); return; }
      if (videoURLs[k]) { setUrl(videoURLs[k]); return; }
      videoStore.get(k).then((b) => { if (!live) return; if (b) { videoURLs[k] = URL.createObjectURL(b); setUrl(videoURLs[k]); } else setUrl(null); });
    };
    load(); videoListeners.add(load);
    return () => { live = false; videoListeners.delete(load); };
  }, [k]);
  return url;
}
async function addReelVideo(k, file) {
  if (!file) return;
  try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch {}
  await videoStore.put(k, file);
  if (videoURLs[k]) { URL.revokeObjectURL(videoURLs[k]); delete videoURLs[k]; }
  videoChanged();
}
async function removeReelVideo(k) {
  await videoStore.del(k);
  if (videoURLs[k]) { URL.revokeObjectURL(videoURLs[k]); delete videoURLs[k]; }
  videoChanged();
}
// add several saved reels in one go: each file is matched to its reel by the [key] in its name, else by its title
function reelForFile(name) {
  const m = name.match(/\[([A-Za-z0-9]+)\]/); if (m && VIDEO_REELS.includes(m[1])) return m[1];
  const low = name.toLowerCase().replace(/\.[a-z0-9]+$/, "");
  const move = Object.keys(EX).sort((a, b) => b.length - a.length).find((n) => low.includes(n.toLowerCase()));
  if (move) return "move:" + move;
  return VIDEO_REELS.find((k) => low.includes(REELS[k][3].toLowerCase()) || low.includes(REELS[k][1].toLowerCase())) || null;
}
async function addManyReelVideos(files) {
  let added = 0; const missed = [];
  for (const f of files) { const k = reelForFile(f.name); if (k) { await addReelVideo(k, f); added++; } else missed.push(f.name); }
  return { added, missed };
}
// the few seconds of the reel that show this move: from its start to the next move's start
function clipFor(name) {
  const e = EX[name]; if (!e || !e[2] || !REELS[e[2]]) return null;
  if (CLIPS[name]) return { k: e[2], start: CLIPS[name][0], end: CLIPS[name][1] };
  if (REELS[e[2]][0] !== "reel") return null;
  const start = typeof e[3] === "number" ? e[3] : 0;
  const later = movesInReel(e[2]).map((n) => EX[n][3]).filter((t) => typeof t === "number" && t > start);
  // stop at the next move, and never loop more than 10 seconds (some reels have extra moves in between)
  const end = later.length ? Math.min(...later, start + 10) : (typeof e[3] === "number" && movesInReel(e[2]).length > 1 ? start + 10 : null);
  return { k: e[2], start, end };
}
function Clip({ clip, url, fit = "contain" }) {
  const ref = useRef(null);
  useEffect(() => {
    const v = ref.current; if (!v) return;
    const toStart = () => { try { v.currentTime = clip.start; } catch {} v.play().catch(() => {}); };
    const onTime = () => { if (clip.end != null && v.currentTime >= clip.end) toStart(); };
    if (v.readyState >= 1) toStart(); else v.addEventListener("loadedmetadata", toStart, { once: true });
    v.addEventListener("timeupdate", onTime); v.addEventListener("ended", toStart);
    return () => { v.removeEventListener("timeupdate", onTime); v.removeEventListener("ended", toStart); };
  }, [url, clip.start, clip.end]);
  return <video ref={ref} src={url} muted playsInline autoPlay preload="auto" style={{ width: "100%", height: "100%", objectFit: fit, background: "#000", display: "block" }} />;
}
// button that picks a saved reel from the phone and stores it
function AddVideoButton({ k, label, style }) {
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  return (
    <>
      <input ref={ref} type="file" accept="video/*" style={{ display: "none" }} onChange={async (e) => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return; setBusy(true); try { await addReelVideo(k, f); } finally { setBusy(false); } }} />
      <button onClick={() => ref.current && ref.current.click()} style={style}>{busy ? "Adding..." : label}</button>
    </>
  );
}

// ---------- weights you lift (kettlebell and loaded plank moves) ----------
const isLoaded = (label, detail = "") => /^KB |kettlebell|goblet|front plank|side plank|farmer|turkish|renegade|suitcase/i.test(label) || /kg/.test(detail);
let LOADS = {}; // move -> [{ date, kg, feel }], set from saved state on every render
const loadStep = (label) => (/plank/i.test(label) ? 2.5 : 2);
const kgTxt = (n) => `${Math.round(n * 10) / 10}kg`;
function loadAdvice(label) {
  const h = LOADS[label] || []; if (!h.length) return null;
  const last = h[h.length - 1], prev = h[h.length - 2];
  if (last.feel === "easy" && prev && prev.feel === "easy" && prev.kg === last.kg) return { last: last.kg, next: last.kg + loadStep(label), why: "it felt easy twice" };
  if (last.feel === "hard") return { last: last.kg, next: last.kg, why: "stay here until it feels easier" };
  return { last: last.kg, next: last.kg, why: "" };
}
function LoadHint({ label, style }) {
  const a = loadAdvice(label); if (!a) return null;
  return <div style={style}>{a.next > a.last ? `⬆ Go up to ${kgTxt(a.next)} today (${kgTxt(a.last)} ${a.why})` : `Last time ${kgTxt(a.last)}${a.why ? `: ${a.why}` : ""}`}</div>;
}

// ---------- this week at a glance (Mon-Sun) ----------
function WeekSummary({ st, ws, plan }) {
  const logs = st.log.filter((l) => l.date >= ws);
  const trained = logs.filter((l) => l.kind === "train").length;
  const recovered = logs.filter((l) => l.kind !== "train").length;
  const minutes = logs.reduce((a, l) => a + (Number(l.minutes) || 0), 0);
  const kcal = logs.reduce((a, l) => a + (Number(l.calories) || 0), 0);
  const ws_ = [...st.weights].sort((a, b) => (a.date < b.date ? -1 : 1));
  const before = ws_.filter((w) => w.date < ws).slice(-1)[0], inWeek = ws_.filter((w) => w.date >= ws);
  const startKg = before ? before.kg : inWeek[0] && inWeek[0].kg, endKg = inWeek.length ? inWeek[inWeek.length - 1].kg : null;
  const moves = Object.entries(st.loads || {}).map(([label, h]) => {
    const now = h.filter((x) => x.date >= ws); if (!now.length) return null;
    const prev = h.filter((x) => x.date < ws).slice(-1)[0];
    const kg = now[now.length - 1].kg, diff = prev ? kg - prev.kg : null;
    const a = loadAdvice(label);
    return { label, kg, diff, up: a && a.next > a.last ? a.next : null };
  }).filter(Boolean).sort((a, b) => a.label.localeCompare(b.label));
  const row = { display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10, padding: "8px 0", borderTop: `1px solid ${C.line}`, fontSize: 15 };
  const signed = (n, unit) => `${n > 0 ? "+" : n < 0 ? "-" : ""}${Math.abs(Math.round(n * 10) / 10)}${unit}`;
  return (
    <div style={cardS}>
      <div style={{ fontSize: 19, fontWeight: 800 }}>This week</div>
      <div style={{ fontSize: 13, color: C.sub, margin: "2px 0 8px" }}>Since Monday {shortDate(ws)}</div>
      <div style={row}><span>Workouts</span><span style={{ fontWeight: 800 }}>{trained} of 5 training · {recovered} of 2 recovery</span></div>
      <div style={row}><span>Time trained</span><span style={{ fontWeight: 800 }}>{minutes} min</span></div>
      <div style={row}><span>Active calories</span><span style={{ fontWeight: 800 }}>{fmtN(kcal)} / {fmtN(plan.weekly)}</span></div>
      <div style={row}><span>Body weight</span><span style={{ fontWeight: 800 }}>{endKg == null ? "Not weighed yet" : startKg != null && startKg !== endKg ? `${kgTxt(endKg)} (${signed(endKg - startKg, "kg")})` : kgTxt(endKg)}</span></div>
      <div style={{ fontSize: 15, fontWeight: 800, margin: "14px 0 2px" }}>Weights lifted</div>
      {moves.length === 0
        ? <div style={{ fontSize: 13, color: C.sub, padding: "6px 0" }}>Nothing logged yet this week. Add the kg at check-in after each workout.</div>
        : moves.map((m) => (
            <div key={m.label} style={row}>
              <span>{m.label}{m.up && <span style={{ display: "block", fontSize: 12, color: C.rest, fontWeight: 700 }}>⬆ ready for {kgTxt(m.up)} next time</span>}</span>
              <span style={{ fontWeight: 800, whiteSpace: "nowrap" }}>{kgTxt(m.kg)}{m.diff ? <span style={{ color: m.diff > 0 ? C.rest : C.red }}> ({signed(m.diff, "kg")})</span> : m.diff === 0 ? <span style={{ color: C.faint, fontWeight: 600 }}> (same)</span> : <span style={{ color: C.faint, fontWeight: 600 }}> (first)</span>}</span>
            </div>
          ))}
    </div>
  );
}

// ============================================================
//  PROGRAMME
// ============================================================
// T = timed, R = reps (one go, used in circuits), S = sets of reps. opts.work = seconds per set.
const T = (label, seconds, detail, rest) => ({ label, type: "time", seconds, detail, rest });
const R = (label, detail, rest, opts = {}) => ({ label, type: "reps", detail, rest, ...opts });
const S = (label, detail, rest, opts = {}) => ({ label, type: "sets", detail, rest, ...opts });
const PR = "60-90s, till fresh";
const PLYO_NOTE = "Fresh legs, full rest. Soft, quiet landings. Stop the set the moment height or form drops.";

const PHASES = { 1: "Foundation", 2: "Build", 3: "Peak" };
const phaseOf = (week) => (week <= 4 ? 1 : week <= 10 ? 2 : 3);
const FOUNDATION_SUB = {
  "Repeated broad jumps": ["Broad jump", (s) => `${s} x 4 · stick it`],
  "Tuck jumps": ["Squat jump", (s) => `${s} x 5 · stick it`],
  "Single-leg hops": ["Lateral line hops", (s) => `${s} x 10 each way`],
  "Hurdle hops": ["Pogo hops", (s) => `${s} x 20`],
  "Bulgarian split squat jumps": ["Split squat jumps", (s) => `${s} x 6 each leg`],
};

const PRIMERS = [
  { name: "Warm-up: hips", tag: "Warm-up", reel: "hipsS", note: "From your saves: move like you're 10 years younger.", items: [
    T("Cossack shift", 40, "40s"), T("Single-leg hip flexor rockback", 40, "40s, switch sides half way"), T("World's greatest stretch", 40, "40s, alternate sides"),
    T("90/90 hip switch with leg extension", 40, "40s"), T("90/90 hip reach", 40, "40s") ] },
  { name: "Warm-up: hips and ankles", tag: "Warm-up", reel: "hipAnkle", note: "From your saves: the full hip and ankle routine.", items: [
    T("Couch stretch", 40, "40s, switch sides half way"), T("90/90 hip rotations", 40, "40s"), T("Hip circles", 40, "40s, switch sides half way"),
    T("Squat-to-stand", 40, "40s"), T("Knee-to-wall ankle rocks", 40, "40s, switch sides half way") ] },
  { name: "Warm-up: strong hips", tag: "Warm-up", reel: "hipsD", note: "From your saves: mobility you can control, not just stretch.", items: [
    T("Figure 4", 40, "40s, switch sides half way"), T("Hurdler stretch", 40, "40s, switch sides half way"), T("Cossack shift", 40, "40s"),
    T("Deep squat knee taps", 40, "40s"), T("Inchworm", 40, "40s") ] },
];

const CORES = {
  X: (r, L) => ({ name: "Core: weighted holds", tag: "Core", cat: "core", rounds: r, roundRest: 60, note: "Brace hard. The weight goes on your back for the front plank and on the top hip for the side plank.", items: [
    T("Front plank", L ? 40 : 50, L ? "12kg on your back" : "20kg on your back", "30s"),
    T("Side plank", 30, L ? "6kg · switch sides half way" : "10-12kg · switch sides half way", "30s"),
    T("Farmer's carry", 40, "heavy · walk 40m", "30s"), R("Dead bug", "8 each side", "30s"), R("Hanging knee raise", "10-12 reps", "30s") ] }),
  Y: (r) => ({ name: "Core: gym ball", tag: "Core", cat: "core", reel: "ballCore", rounds: r, roundRest: 60, note: "From your saves: rock solid abs from one ball. Control over speed.", items: [
    R("Stability ball pikes", "10 reps", "30s"), R("Body saw", "10 reps", "30s"), R("Stir the pot", "8 each way", "30s"),
    R("Ball plank knee raises", "10 each side", "30s"), R("Dead bug ball pass", "8 each side", "30s") ] }),
  Z: (r) => ({ name: "Core: kettlebell planks", tag: "Core", cat: "core", reel: "kbCore", rounds: r, roundRest: 60, note: "From your saves: strength, rotation and stability under load.", items: [
    R("KB rotational plank", "6 each side", "30s"), R("KB around-the-world plank", "6 each way", "30s"),
    R("KB plank drag", "8 each side", "30s"), R("Pallof press", "10 each side · 2s hold", "30s") ] }),
  W: (r, L) => ({ name: "Core: gymnast style", tag: "Core", cat: "core", reel: "compress", rounds: r, roundRest: 60, note: "From your saves: long spine, slow reps.", items: [
    R("Seated compression leg lifts", "10 reps", "30s"), T("V-sit hold", L ? 20 : 30, L ? "20s" : "30s", "30s"),
    R("Hanging knee raise around the worlds", "6 each way", "30s"), T("Hollow hold", 30, "30s", "30s"), T("Bear plank hold", 30, "30s", "30s") ] }),
};

const FINISHERS = {
  combo: { name: "Finisher: 60-rep combo", tag: "Finisher", cat: "finish", reel: "combo60", rounds: 2, roundRest: 60, note: "From your saves: 10 reps of each, straight through. Rest only between rounds.", items: [
    R("Squat with oblique twist", "10 reps", "10s", { work: 30 }), R("Split squat jumps", "10 reps", "10s", { work: 30 }), R("Squat thrust with jump", "10 reps", "10s", { work: 35 }),
    R("Mountain climbers", "10 each leg", "10s", { work: 25 }), R("Push-ups", "10 reps", "10s", { work: 30 }), R("Tyson push-ups", "10 reps", "10s", { work: 35 }) ] },
  row: { name: "Finisher: row", tag: "Finisher", cat: "finish", items: [T("Row 500m", 130, "500m, hard")] },
  slam: { name: "Finisher: med-ball slams", tag: "Finisher", cat: "finish", rounds: 5, roundRest: 30, items: [T("Med-ball slams", 30, "30s all-out")] },
  bike: { name: "Finisher: bike sprints", tag: "Finisher", cat: "finish", rounds: 6, roundRest: 0, items: [T("Bike sprint", 20, "20s all-out", 0), T("Easy pedal", 40, "40s easy")] },
  swings: { name: "Finisher: kettlebell swings", tag: "Finisher", cat: "finish", items: [S("KB swings", "5 x 15", "30s")] },
  carry: { name: "Finisher: carries", tag: "Finisher", cat: "finish", items: [S("Farmer's carry", "3 x 40m heavy", "60s", { work: 40 })] },
  jog: { name: "Cool-down jog", tag: "Cool-down", cat: "finish", items: [T("Easy jog", 480, "8 min, easy")] },
};

const DAYS = {
  power1: { title: "Jump & Legs", kind: "train", watch: "High Intensity Interval Training",
    focus: "Jumping power first while you're fresh, then leg strength, then core.",
    core: ["X", "Y", "Z"], fin: ["combo", "slam", "bike"],
    build: ({ s, v }) => [
      { name: "Jumps", tag: "Jumps", cat: "plyo", reel: ["plyo10", "athlete5", "plyoEase"][v], note: PLYO_NOTE, items: [
        [S("Pogo hops", `${s} x 20`, PR), S("Squat jump", `${s} x 5 · stick it`, PR), S("Box jump", `${s} x 5 · step down`, PR), S("Broad jump", `${s} x 4 · stick it`, PR)],
        [S("Explosive plate hops", `${s} x 8`, PR), S("Seated box jump", `${s} x 5`, PR), S("Box jump", `${s} x 5 · step down`, PR), S("Split squat jumps", `${s} x 6 each leg`, PR)],
        [S("Kneeling jump", `${s} x 5 · stick it`, PR), S("Tuck jumps", `${s} x 5`, PR), S("Repeated broad jumps", `${s} x 3 in a row`, PR), S("Step-up jumps", `${s} x 6 each leg`, PR)],
      ][v] },
      { name: "Leg strength", tag: "Legs", cat: "strength", note: "Controlled and full range.", items: [
        [S("Goblet squat", `${s} x 10`, "90s"), S("Single-leg RDL", `${s} x 8 each leg`, "90s"), S("Bulgarian split squat", `${s} x 8 each leg`, "90s")],
        [S("KB sumo deadlift", `${s} x 10`, "90s"), S("Reverse lunge and press", `${s} x 8 each side`, "90s"), S("Cossack squat", `${s} x 8 each side`, "90s")],
        [S("Explosive box squat", `${s} x 6 · drive up fast`, "2 min"), S("Step-up with knee drive", `${s} x 8 each leg`, "90s"), S("Copenhagen plank", `${s} x 20s each side`, "45s")],
      ][v] },
    ] },
  upper: { title: "Upper Body & Core", kind: "train", watch: "Functional Strength Training",
    focus: "Explosive upper body while fresh, then pulling and pressing strength, then core.",
    core: ["W", "X", "Y"], fin: ["swings", "carry", "row"],
    build: ({ s, v }) => [
      { name: "Explosive upper body", tag: "Power", cat: "plyo", reel: "pushups", note: "Every rep fast. Full rest between sets.", items: [
        [S("Explosive press-ups", `${s} x 5`, "90s"), S("Med-ball chest pass", `${s} x 8`, "60s")],
        [S("Explosive press-ups", `${s} x 5`, "90s"), S("Med-ball overhead slam", `${s} x 8`, "60s")],
        [S("Explosive press-ups", `${s} x 5`, "90s"), S("Med-ball scoop toss", `${s} x 6 each side`, "60s")],
      ][v] },
      { name: "Pull and push strength", tag: "Upper", cat: "strength", note: "Full range, control the lowering.", items: [
        [S("Pull-ups", `${s} x 6-8`, "2 min"), S("Dips", `${s} x 8-12`, "2 min"), S("KB push press", `${s} x 8 each arm`, "90s"), S("Renegade row", `${s} x 8 each arm`, "90s")],
        [S("Chin-ups", `${s} x 6-8`, "2 min"), S("Pike push-ups", `${s} x 8-10`, "2 min"), S("Renegade row", `${s} x 8 each arm`, "90s"), S("Tempo push-ups", `${s} x 12 · 3s down`, "90s")],
        [S("Pull-ups", `${s} x 6-8`, "2 min"), S("KB clean and press", `${s} x 6 each arm`, "90s"), S("Dips", `${s} x 8-12`, "2 min"), S("Dead hang", "2 x as long as you can, aim for 60s", "90s", { work: 60 })],
      ][v] },
    ] },
  power2: { title: "Side-to-Side Power", kind: "train", watch: "High Intensity Interval Training",
    focus: "Sideways power and rotation: the athletic stuff. Then single-leg strength and core.",
    core: ["Z", "W", "X"], fin: ["slam", "bike", "combo"],
    build: ({ s, v }) => [
      { name: "Jumps: sideways and rotation", tag: "Jumps", cat: "plyo", reel: ["plyoEase", "plyoStart", "athlete5"][v], note: PLYO_NOTE, items: [
        [S("Skater bounds", `${s} x 5 each side`, PR), S("Lateral line hops", `${s} x 10 each way`, PR), S("Lateral split squat jumps", `${s} x 5 each side`, PR), S("Med-ball rotational throw", `${s} x 6 each side`, PR)],
        [S("Single-leg hops", `${s} x 4 each leg`, PR), S("Balance-pad landing stick", `${s} x 5 each leg`, PR), S("Bulgarian split squat jumps", `${s} x 5 each leg`, PR), S("Med-ball overhead slam", `${s} x 8`, PR)],
        [S("Hurdle hops", `${s} x 5`, PR), S("Skater bounds", `${s} x 5 each side`, PR), S("Split squat jumps", `${s} x 6 each leg`, PR), S("Med-ball scoop toss", `${s} x 6 each side`, PR)],
      ][v] },
      { name: "Single-leg strength and rotation", tag: "Legs", cat: "strength", note: "Own every position. Slow on the way down.", items: [
        [S("Lateral lunge", `${s} x 8 each side`, "90s"), S("KB windmill", "3 x 5 each side", "60s"), S("Pallof press", `${s} x 10 each side`, "45s")],
        [S("Cossack squat", `${s} x 8 each side`, "90s"), S("Single-leg RDL", `${s} x 8 each leg`, "90s"), S("KB around the worlds", "3 x 10 each way", "45s")],
        [S("Reverse lunge and press", `${s} x 8 each side`, "90s"), S("Turkish get-up", "3 x 2 each side", "90s"), S("Lateral med-ball swings", "3 x 10 each side", "45s")],
      ][v] },
    ] },
  engine: { title: "Kettlebell Cardio", kind: "train", watch: "High Intensity Interval Training",
    focus: "The big calorie day. Kettlebell circuits from your saves, then core.",
    core: ["Y", "Z", "W"], fin: ["carry", "bike", "jog"],
    build: ({ v, phase, lighter, length, cut = 0 }) => {
      const rr = (lighter ? 3 : phase === 1 ? 4 : 5) - (length === 45 ? 1 : 0) - cut;
      const em = length === 45 ? 6 : 8;
      return [
        { name: "Quick jumps", tag: "Jumps", cat: "plyo", note: "Two quick sets to wake up the legs.", items: [S("Pogo hops", "2 x 20", "60s"), S("Broad jump", "2 x 3 · stick it", "60s")] },
        [
          { name: `250-rep kettlebell set · ${rr} rounds`, tag: "Cardio", cat: "cond", reel: "kb250", rounds: rr, roundRest: 60, note: "From your saves: 5 moves, 1 kettlebell, 10 reps each.", items: [
            R("KB swings", "10 reps", "10s"), R("KB halos", "10 reps in total", "10s"), R("KB around the worlds", "10 reps in total", "10s"), R("KB sumo deadlift", "10 reps", "10s"), R("KB squeeze press", "10 reps", "10s")] },
          { name: `20-minute kettlebell circuit · ${lighter ? 2 : 3} rounds`, tag: "Cardio", cat: "cond", reel: "kb20", rounds: lighter ? 2 : 3, roundRest: 60, note: "From your saves: 30s on, 30s off.", items: [
            T("KB swings", 30, "30s on", "30s"), T("Goblet squat", 30, "30s on", "30s"), T("Reverse lunge", 30, "30s on", "30s"),
            T("Push-up + mountain climbers", 30, "30s on", "30s"), T("KB RDL", 30, "30s on", "30s"), T("KB around the worlds", 30, "30s on", "30s")] },
          { name: `Every minute: swings and get-ups · ${em * 2} min`, tag: "Cardio", cat: "cond", rounds: em, roundRest: 0, note: "Do the reps at the start of each minute, rest for whatever's left.", items: [
            T("KB swings", 60, "15 swings, then rest", 0), T("Turkish get-up", 60, "1 each side, then rest", 0)] },
        ][v],
      ];
    } },
  speed: { title: "Run & Speed", kind: "train", watch: "Running",
    focus: "Running form and speed, working toward the 1km and 100m tests. Then core.",
    core: ["X", "W", "Z"], fin: ["jog", "jog", "jog"],
    build: ({ v, phase, lighter, length }) => {
      const n = (lighter ? 4 : 6) + (phase - 1) * 2 + (length === 60 ? 2 : 0);
      const km = phase === 1 || lighter || length === 45 ? 2 : 3;
      return [
        { name: "Running drills", tag: "Drills", cat: "drill", reel: "twitchy", note: "Sharpen your running form before going fast.", items: [
          S("A-skips", "2 x 20m", "20s", { work: 20 }), S("High knees", "2 x 20m", "20s", { work: 20 }), S("Pogo hops", "2 x 15", "20s"), S("Carioca", "2 x 20m each way", "20s", { work: 30 })] },
        [
          { name: `Sprints · ${n} rounds`, tag: "Run", cat: "run", rounds: n, roundRest: 0, note: "Track or treadmill. 15 seconds fast, 45 seconds walk.", items: [T("Sprint", 15, "fast", 0), T("Walk back", 45, "recover")] },
          { name: "1km repeats", tag: "Run", cat: "run", note: "Practising the test: 1km in under 6 minutes.", items: [S("1km run", `${km} x 1km at 6:00 pace`, "2 min", { work: 360 })] },
          { name: "Strides", tag: "Run", cat: "run", note: "Building toward the 100m in under 15 seconds.", items: [S("Strides", `${(lighter ? 4 : 6) + (length === 60 ? 2 : 0)} x 100m, build to fast`, "60s", { work: 20 })] },
        ][v],
      ];
    } },
  rec1: { title: "Recovery: Mobility", kind: "recover", watch: "Flexibility",
    focus: "Light day. Easy walk for the calories, then this mobility session from your saves.",
    walk: "30-45 min easy walk",
    build: () => [
      { name: "Mobility: active rest", tag: "Mobility", cat: "mobility", flow: true, reel: "mobMon", note: "From your saves: the 'Mobility Monday' routine.", items: [
        T("Forward fold to deep squat", 120, "2 min, flow between them"), R("Deep squat knee taps", "10 each side"), R("Tactical frog", "10 slow reps"),
        R("Elevated single-leg lifts", "10 each leg"), R("Cossack to hip rotations", "8 each side, light")] },
      { name: "Light core", tag: "Core", cat: "core", flow: true, note: "Just switch it on. No weight, no grinding.", items: [R("Bird dog", "10 each side"), R("Dead bug", "8 each side")] },
      { name: "Foam roll and hang", tag: "Recovery", cat: "mobility", items: [T("Foam roll", 480, "8 min: legs, glutes, upper back", "20s"), S("Dead hang", "2 x 30-60s", "45s", { work: 45 })] },
    ] },
  rec2: { title: "Recovery: Hips & Back", kind: "recover", watch: "Flexibility",
    focus: "Light day. A long easy walk, then open the hips and reset the lower back.",
    walk: "45-60 min easy walk",
    build: () => [
      { name: "Hips: 6 moves", tag: "Mobility", cat: "mobility", flow: true, reel: "hips6", note: "From your saves: these keep the hips open.", items: [
        T("Seated straddle reach", 30, "30s"), T("90/90 hip switches", 30, "30s"), T("Cossack reach", 30, "30s"),
        T("Frog hold", 30, "30s"), T("Standing knee raise hold", 30, "30s, switch legs half way"), T("Leg swings", 30, "30s, front and side")] },
      { name: "Lower back reset (foam roller)", tag: "Back", cat: "mobility", flow: true, reel: "back", note: "From your saves: 10 slow reps per move.", items: [
        R("Roller squeeze leg lifts", "10 slow reps"), R("Roller squeeze rock backs", "10 slow reps"), R("Scorpion cross-overs", "10 slow reps"), R("Bear hover rock backs", "10 slow reps")] },
      { name: "Daily 30 and hang", tag: "Recovery", cat: "mobility", reel: "daily30", items: [R("Hindu push-ups", "10-15 reps", "20s"), S("Dead hang", "2 x 30-60s", "45s", { work: 45 })] },
    ] },
};
const SCHEDULE = { 1: "power1", 2: "upper", 3: "rec1", 4: "power2", 5: "engine", 6: "speed", 0: "rec2" };

// ---------- weekly step-up inside each phase ----------
// step = how many normal (not lighter) weeks have already passed in this phase, capped at 3.
// Each step: +1 rep and +5s on holds for strength, core and finishers; jumps get +1 rep from step 2
// (quality first); easy runs get +1 minute. Lighter weeks get no step-up.
const PHASE_START = { 1: 1, 2: 5, 3: 11 };
const stepOf = (week) => {
  let n = 0;
  for (let w = PHASE_START[phaseOf(week)]; w < week; w++) if (w % 4 !== 0) n++;
  return Math.min(3, n);
};
const NO_STEP = /get-up|carry|sprint|run|row|bike|jog|pedal|dead hang|foam/i;
const bumpText = (d, addReps, addSecs) => d.replace(/^(\d+\s*x\s*)?(\d+)(?:-(\d+))?(?!\d)(s\b|\s*(?:min|m\b|km))?/, (all, sets = "", a, b, unit) => {
  if (unit && !/^s$/.test(unit)) return all; // minutes or metres: leave alone
  const add = unit ? addSecs : addReps;
  if (!add) return all;
  return `${sets}${Number(a) + add}${b ? "-" + (Number(b) + add) : ""}${unit || ""}`;
});
const stepItem = (it, cat, step) => {
  if (!step || NO_STEP.test(it.label)) {
    if (step && cat === "run" && it.type === "time" && it.seconds >= 600) return { ...it, seconds: it.seconds + 60 * step, detail: it.detail && it.detail.replace(/^(\d+)\s*min/, (m, n) => `${Number(n) + step} min`) };
    return it;
  }
  if (cat === "plyo") return step >= 2 && it.type !== "time" ? { ...it, detail: bumpText(it.detail || "", 1, 0) } : it;
  if (!["strength", "core", "finish"].includes(cat)) return it;
  if (it.type === "time") {
    if (it.seconds > 90) return it;
    const sec = it.seconds + 5 * step;
    return { ...it, seconds: sec, detail: (it.detail || "").replace(/^(\d+)s/, `${sec}s`) };
  }
  const detail = bumpText(it.detail || "", step, 5 * step);
  return { ...it, detail, ...(it.work ? { work: it.work + 3 * step } : {}) };
};

// ---------- building a session ----------
const buildSession = (dayKey, week, variant, length, lighter, trim = {}) => {
  const def = DAYS[dayKey];
  const phase = phaseOf(week);
  const s = Math.max(2, (phase === 1 ? 3 : 4) - (lighter ? 1 : 0) - (trim.cut || 0));
  const rounds = Math.max(1, (lighter || phase === 1 ? 2 : 3) + (trim.extra || 0));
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
    const main = def.build({ s, v: variant, phase, lighter, length, cut: trim.cut || 0 }).map((b) => {
      let items = b.items.map(sub);
      if (trim.drop && (b.cat === "plyo" || b.cat === "strength") && items.length > 2) items = items.slice(0, Math.max(2, items.length - trim.drop));
      return { ...b, items };
    });
    blocks = [
      { name: "Warm-up: skipping", tag: "Warm-up", cat: "warm", note: "Light on the feet, find a rhythm, mix in some footwork.", items: [T("Skip rope", skip * 60, `${skip} min, easy`, 20)] },
      { ...PRIMERS[variant], cat: "warm", flow: true },
      ...main,
      CORES[def.core[variant]](rounds, lighter),
    ];
    if (length === 60) blocks.push(FINISHERS[def.fin[variant]]);
  }
  const step = def.kind === "recover" || lighter ? 0 : stepOf(week);
  if (step) blocks = blocks.map((b) => ({ ...b, items: b.items.map((it) => stepItem(it, b.cat, step)) }));
  return { key: dayKey, title: def.title, kind: def.kind, watch: def.watch, focus: def.focus, walk: def.walk, blocks, phase, lighter, step };
};

// ---------- turning a session into a timed run-through ----------
const secs = (r) => {
  if (r == null) return null;
  if (typeof r === "number") return r;
  if (/till fresh/.test(r)) return 75;
  const m = String(r).match(/(\d+)\s*(s|min)/);
  if (!m) return null;
  return m[2] === "min" ? Number(m[1]) * 60 : Number(m[1]);
};
const setsOf = (it) => { const m = (it.detail || "").match(/^(\d+)\s*x\s/); return m ? Number(m[1]) : 1; };
const repsPart = (it) => { const d = it.detail || ""; return /^\d+\s*x\s/.test(d) ? d.replace(/^\d+\s*x\s*/, "") : d; };
const eachSide = (it) => /each|switch (sides|legs)|alternate/.test(it.detail || "");
const workFor = (it, cat) => {
  if (it.work) return it.work;
  if (it.type === "time") return it.seconds;
  const r = repsPart(it);
  const each = /each/.test(r);
  const t = r.match(/^(\d+)s/);
  if (t) return Number(t[1]) * (each ? 2 : 1);
  const range = r.match(/^(\d+)-(\d+)/);
  const n = range ? Number(range[2]) : Number((r.match(/\d+/) || ["10"])[0]);
  let per = cat === "plyo" ? 3.5 : 3;
  if (/3s down|slow/.test(it.detail || "")) per = 5;
  if (/pogo|line hops|plate hops|swings|halos|around the worlds/i.test(it.label)) per = 1.8;
  if (/get-up/i.test(it.label)) per = 25;
  if (/hold/.test(r)) per += 2;
  return clamp(Math.round(((each ? n * 2 : n) * per + 5) / 5) * 5, 20, 90);
};
const targetText = (it, circuit) => {
  const r = circuit ? (it.detail || "") : repsPart(it);
  return r.replace(/^(\d+(?:-\d+)?)(?=\s*(·|$|each|\(|in a row))/, "$1 reps");
};

const toSteps = (session, restScale = 1) => {
  const steps = [];
  const B = session.blocks;
  B.forEach((b, bi) => {
    const rounds = b.rounds || 1;
    const circuit = !!b.rounds;
    for (let r = 1; r <= rounds; r++) {
      b.items.forEach((it, ii) => {
        const sets = circuit ? 1 : (it.type === "time" ? 1 : setsOf(it));
        const w = workFor(it, b.cat);
        for (let s = 1; s <= sets; s++) {
          steps.push({ kind: "work", dur: w, bi, ii, label: it.label, target: targetText(it, circuit || it.type === "time"),
            set: s, sets, round: r, rounds, block: b.name, reel: b.reel, sides: it.type === "time" && w >= 30 && eachSide(it) });
          const lastSet = s === sets, lastItem = ii === b.items.length - 1, lastRound = r === rounds;
          let rest;
          if (!lastSet) rest = secs(it.rest) ?? 60;
          else if (!lastItem) rest = b.flow ? 8 : circuit ? (secs(it.rest) ?? 10) : Math.max(20, secs(it.rest) ?? 30);
          else if (!lastRound) rest = b.roundRest ?? 60;
          else rest = bi < B.length - 1 ? 30 : 0;
          if (rest >= 45 && restScale < 1) rest = Math.max(40, Math.round((rest * restScale) / 5) * 5);
          if (rest > 0) steps.push({ kind: "rest", dur: rest, bi, block: b.name, between: lastSet && lastItem });
        }
      });
    }
  });
  // every rest knows what's next
  for (let i = steps.length - 1, next = null; i >= 0; i--) {
    if (steps[i].kind === "work") next = steps[i]; else steps[i].next = next;
  }
  if (steps.length) steps.unshift({ kind: "ready", dur: 10, next: steps[0], block: "Get ready" });
  let t = 0;
  steps.forEach((st) => { st.start = t; t += st.dur; });
  return steps;
};

// Fit the session to 45 or 60 minutes: shorten rests first, then drop an extra, then a set.
const TRIMS = [{ r: 1 }, { r: 0.85 }, { r: 0.85, drop: 1 }, { r: 0.75, drop: 1 }, { r: 0.75, drop: 1, cut: 1 }, { r: 0.7, drop: 2, cut: 1 }, { r: 0.7, drop: 2, cut: 1, extra: -1 }];
const planSession = (dayKey, week, variant, length, lighter) => {
  let out = null;
  for (const t of TRIMS) {
    const s = buildSession(dayKey, week, variant, length, lighter, t);
    const steps = toSteps(s, t.r);
    const total = steps.length ? steps[steps.length - 1].start + steps[steps.length - 1].dur : 0;
    out = { ...s, steps, total, trim: t };
    if (s.kind === "recover" || total <= length * 60 + 90) break;
  }
  // too short? add a core round (or two)
  if (out.kind === "train") {
    for (const extra of [1, 2]) {
      if (out.total >= length * 60 - 300) break;
      const t = { ...out.trim, extra };
      const s = buildSession(dayKey, week, variant, length, lighter, t);
      const steps = toSteps(s, t.r || 1);
      const total = steps[steps.length - 1].start + steps[steps.length - 1].dur;
      if (total > length * 60 + 90) break;
      out = { ...s, steps, total, trim: t };
    }
  }
  return out;
};

// ============================================================
//  CALORIES: Mifflin-St Jeor + the 7,700 kcal per kg rule
// ============================================================
const planFor = (p, kg, today) => {
  const age = p.age || 35;
  const bmr = 10 * kg + 6.25 * p.heightCm - 5 * age + (p.sex === "female" ? -161 : 5);
  const everyday = bmr * 1.3;
  const daysLeft = Math.max(7, daysBetween(today, p.targetDate));
  const toLose = Math.max(0, kg - p.goalWeight);
  const rawDeficit = (toLose * 7700) / daysLeft;
  const deficit = Math.min(rawDeficit, 1000);
  const scale = kg / 87;
  const burnTrain = Math.round((700 * scale) / 10) * 10;
  const burnRecover = Math.round((400 * scale) / 10) * 10;
  const realExercise = ((5 * burnTrain + 2 * burnRecover) / 7) * 0.7;
  const eat = Math.max(Math.round(bmr / 50) * 50, Math.round((everyday + realExercise - deficit) / 50) * 50);
  const protein = Math.round((2 * p.goalWeight) / 5) * 5;
  return { bmr: Math.round(bmr), eat, protein, burnTrain, burnRecover, weekly: 5 * burnTrain + 2 * burnRecover,
    perWeek: toLose / (daysLeft / 7), deficit: Math.round(deficit), capped: rawDeficit > 1000, toLose, daysLeft, ageMissing: !p.age };
};

const TESTS = [
  "Bench press 1 x bodyweight, 1 clean rep", "Squat 1.5 x bodyweight, full depth", "Deadlift 2 x bodyweight, 1 rep",
  "Run 1km in under 6 minutes", "10 strict pull-ups, dead hang to chin over bar", "50 push-ups unbroken, chest to floor",
  "2-minute plank, straight line", "Sprint 100m in under 15 seconds", "Farmer's carry your bodyweight for 50m", "Touch your toes, flat-footed",
];
const MEALS = [
  ["Grilled chicken power salad", "about 400 kcal, 55g protein", "@trayreborn"],
  ["Protein oats with berries", "filling breakfast, easy to repeat", "@taylorallwell__2.0"],
  ["Crispy carrot wrap with chilli chicken", "high protein, lower carb", "@ashmeredith11"],
  ["Jerk chicken poppers", "250 kcal, 25g protein a serving", "@itzpmartin"],
  ["Garlic parmesan chicken sheet-pan wraps", "batch for the week", "@jalalsamfit"],
  ["Sweet potato, steak and avocado crema", "after training", "@foodbybrandon_"],
  ["Potato taco shells for burger night", "lighter swap for buns", "@alexastancofit"],
  ["Lasagna-style wrap bake", "comfort food, lighter", "@recipesbyvictoria"],
  ["Low-calorie sweet snacks", "for the evening sweet tooth", "@foodiesguide__"],
  ["Mediterranean whole-food day", "oily fish, veg, olive oil, fibre", "@risytraining"],
  ["Banana with a pinch of sea salt", "quick fuel before a session", "@factsdailyy"],
];
const FOOD_RULES = [
  "1kg of fat is about 7,700 kcal. Your daily target already builds that in.",
  "You can't out-train a bad diet: watches overstate the burn.",
  "Log food for the first 2 weeks as a check. Most people eat too little protein.",
  "Pick foods that fill you up for the calories: protein, veg, fruit, potatoes, oats.",
  "Sleep, stress and food first. The fat comes off easier.",
];

// ============================================================
//  SOUND, VOICE, SCREEN
// ============================================================
const audio = { ctx: null };
const unlockAudio = () => { try { if (!audio.ctx) audio.ctx = new (window.AudioContext || window.webkitAudioContext)(); audio.ctx.resume(); } catch { /* ignore */ } };
const beep = (freq = 880, ms = 130) => {
  try {
    const c = audio.ctx; if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.frequency.value = freq; o.connect(g); g.connect(c.destination);
    g.gain.setValueAtTime(0.0001, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.35, c.currentTime + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + ms / 1000);
    o.start(); o.stop(c.currentTime + ms / 1000 + 0.02);
  } catch { /* ignore */ }
};
const say = (text) => {
  try { const s = window.speechSynthesis; if (!s) return; s.cancel(); const u = new SpeechSynthesisUtterance(text); u.rate = 1.03; s.speak(u); } catch { /* ignore */ }
};

// ============================================================
//  SMALL PIECES
// ============================================================
const cardS = { background: C.card, borderRadius: 22, padding: 18, marginBottom: 14, boxShadow: "0 1px 2px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.04)" };
const h2S = { fontSize: 13, fontWeight: 700, color: C.sub, letterSpacing: "0.02em", margin: 0 };
const bigBtn = (bg = C.ink, fg = "#fff") => ({ width: "100%", padding: "17px 18px", borderRadius: 18, border: "none", background: bg, color: fg, fontSize: 17, fontWeight: 700, cursor: "pointer", fontFamily: FONT });
const ghostBtn = { width: "100%", padding: "14px 18px", borderRadius: 16, border: `1px solid ${C.line}`, background: C.card, color: C.ink, fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: FONT };
const inpS = { background: "#F7F6F2", border: `1px solid ${C.line}`, borderRadius: 12, color: C.ink, padding: "12px 14px", fontSize: 16, fontFamily: FONT, boxSizing: "border-box", outline: "none" };
const seg = (on) => ({ flex: 1, padding: "10px 0", borderRadius: 12, border: "none", cursor: "pointer", fontSize: 14, fontWeight: 700, fontFamily: FONT,
  background: on ? "#fff" : "transparent", color: on ? C.ink : "rgba(255,255,255,0.85)", boxShadow: on ? "0 1px 3px rgba(0,0,0,0.15)" : "none" });

function Photo({ name, h = 200, radius = 18, label }) {
  const img = (EX[name] || [])[1];
  const reel = (EX[name] || [])[2];
  const reelClip = clipFor(name);
  const reelUrl = useReelVideo(reelClip && reelClip.k);
  const mine = useReelVideo(name ? "move:" + name : null);
  const url = mine || reelUrl;
  const clip = mine ? { start: 0, end: null } : reelClip;
  return (
    <div style={{ position: "relative", height: h, borderRadius: radius, overflow: "hidden", background: url ? "#000" : "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}>
      {url ? <Clip clip={clip} url={url} /> : img
        ? <img src={photoSrc(img)} onError={(e) => { if (!e.currentTarget.dataset.f) { e.currentTarget.dataset.f = 1; e.currentTarget.src = `${EXDB}${img}/0.jpg`; } }} alt={name} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
        : <div style={{ textAlign: "center", padding: 16 }}>
            <div style={{ fontSize: 40, lineHeight: 1 }}>{reel ? "🎬" : "▶"}</div>
            <div style={{ fontSize: 13, color: C.sub, marginTop: 8, fontWeight: 600 }}>{reel ? (atLabel(name) ? `Shown in your saved reel at ${atLabel(name)}` : "Shown in your saved reel") : "Shown in the video link"}</div>
            <div style={{ fontSize: 12, color: C.faint, marginTop: 4 }}>{reelClip ? "Add the reel in Settings to play it here" : "Add your own video below to play it here"}</div>
          </div>}
      {label && <span style={{ position: "absolute", left: 10, top: 10, background: C.ink, color: "#fff", fontSize: 11, fontWeight: 800, letterSpacing: "0.06em", borderRadius: 8, padding: "4px 8px" }}>{label}</span>}
    </div>
  );
}

function Thumb({ name }) {
  const img = (EX[name] || [])[1];
  return (
    <div style={{ width: 58, height: 58, borderRadius: 14, overflow: "hidden", background: "#fff", border: `1px solid ${C.line}`, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
      {img ? <img src={photoSrc(img)} onError={(e) => { if (!e.currentTarget.dataset.f) { e.currentTarget.dataset.f = 1; e.currentTarget.src = `${EXDB}${img}/0.jpg`; } }} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <span style={{ fontSize: 22 }}>🎬</span>}
    </div>
  );
}

function ReelEmbed({ k, name }) {
  const [type, code, who, title] = REELS[k];
  const online = useOnline();
  const at = name ? atLabel(name) : "";
  return (
    <div>
      <div style={{ fontSize: 13, color: C.sub, marginBottom: 8 }}>From your saves: <b style={{ color: C.ink }}>@{who}</b> · {title}</div>
      {at && (
        <div style={{ background: C.soft, color: C.work, borderRadius: 12, padding: "10px 12px", fontSize: 15, fontWeight: 800, marginBottom: 10 }}>
          {at.startsWith("slide") ? `This move is on ${at} of the post. Swipe to it.` : `This move starts at ${at}. Skip ahead to it.`}
        </div>
      )}
      {online ? (
        <div style={{ borderRadius: 16, overflow: "hidden", border: `1px solid ${C.line}`, background: "#fff" }}>
          <iframe title={`${who} reel`} src={`https://www.instagram.com/${type}/${code}/embed/`} style={{ width: "100%", height: 560, border: "none", display: "block" }} allow="autoplay; encrypted-media" />
        </div>
      ) : (
        <div style={{ borderRadius: 16, border: `1px dashed ${C.line}`, background: "#fff", padding: "22px 16px", textAlign: "center" }}>
          <div style={{ fontSize: 28 }}>📶</div>
          <div style={{ fontSize: 15, fontWeight: 700, color: C.ink, marginTop: 6 }}>No signal right now</div>
          <div style={{ fontSize: 14, color: C.sub, marginTop: 4, lineHeight: 1.45 }}>The reel needs internet. The photo and how-to above work without it, and the workout keeps running.</div>
        </div>
      )}
      <a href={reelUrl(k)} target="_blank" rel="noreferrer" style={{ display: "block", textAlign: "center", fontSize: 14, color: C.work, fontWeight: 700, marginTop: 10, textDecoration: "none" }}>Open in Instagram</a>
    </div>
  );
}

function ReelRow({ k }) {
  const url = useReelVideo(k);
  const [, , who, title] = REELS[k];
  const n = movesInReel(k).length;
  return (
    <div style={{ padding: "12px 0", borderTop: `1px solid ${C.line}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 15, fontWeight: 700 }}>{title}</div>
          <div style={{ fontSize: 13, color: C.sub }}>@{who} · {n} move{n === 1 ? "" : "s"}</div>
        </div>
        {url
          ? <button onClick={() => removeReelVideo(k)} style={{ background: "none", border: "none", color: C.rest, fontWeight: 800, fontSize: 14, cursor: "pointer", fontFamily: FONT, whiteSpace: "nowrap" }}>✓ Added</button>
          : <AddVideoButton k={k} label="Add" style={{ padding: "8px 16px", borderRadius: 999, border: "none", background: C.ink, color: "#fff", fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: FONT }} />}
      </div>
      {!url && <a href={reelUrl(k)} target="_blank" rel="noreferrer" style={{ fontSize: 13, color: C.work, fontWeight: 700, textDecoration: "none" }}>Open in Instagram to save it</a>}
    </div>
  );
}
function AddAllButton() {
  const ref = useRef(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div style={{ margin: "10px 0 6px" }}>
      <input ref={ref} type="file" accept="video/*" multiple style={{ display: "none" }} onChange={async (e) => {
        const fs = [...(e.target.files || [])]; e.target.value = ""; if (!fs.length) return;
        setBusy(true); setMsg("");
        try { const r = await addManyReelVideos(fs); setMsg(`Added ${r.added} reel${r.added === 1 ? "" : "s"}.` + (r.missed.length ? ` Couldn't match: ${r.missed.join(", ")}. Add those with the row buttons below.` : "")); }
        catch { setMsg("Something went wrong adding them. Try a few at a time."); }
        finally { setBusy(false); }
      }} />
      <button onClick={() => ref.current && ref.current.click()} style={{ width: "100%", padding: "14px", borderRadius: 14, border: "none", background: C.ink, color: "#fff", fontWeight: 800, fontSize: 15, cursor: "pointer", fontFamily: FONT }}>{busy ? "Adding..." : "Add all at once"}</button>
      <div style={{ fontSize: 13, color: C.sub, marginTop: 6, lineHeight: 1.45 }}>Pick every video in the Dropbox folder "Coach reel videos", then "Ready for the app". Each one finds its own reel. A video named after a move (for example "Hollow hold.mp4") goes to that move.</div>
      {msg && <div style={{ fontSize: 13, color: C.rest, fontWeight: 700, marginTop: 6 }}>{msg}</div>}
    </div>
  );
}
function ReelVideos() {
  const [count, setCount] = useState(0);
  useEffect(() => { const f = () => videoStore.keys().then((ks) => setCount(ks.filter((k) => VIDEO_REELS.includes(k)).length)); f(); videoListeners.add(f); return () => videoListeners.delete(f); }, []);
  return (
    <div style={cardS}>
      <div style={h2S}>YOUR REEL VIDEOS · {count} OF {VIDEO_REELS.length} ADDED</div>
      <div style={{ fontSize: 14, color: C.sub, lineHeight: 1.5, margin: "8px 0 4px" }}>
        Add a reel once and every move in it plays right in the workout: just that move, silent, on a loop, even with no signal. Save the reel to your phone first (in Instagram tap the share arrow, then Download; if there's no Download, screen-record it). Videos stay on this phone only. Tap ✓ Added to remove one.
      </div>
      <AddAllButton />
      {VIDEO_REELS.map((k) => <ReelRow key={k} k={k} />)}
    </div>
  );
}

function ReelVideoNote({ k }) {
  const url = useReelVideo(k);
  if (!canVideo(k)) return null;
  return url
    ? <div style={{ fontSize: 13, color: C.rest, fontWeight: 700, marginTop: 10, textAlign: "center" }}>✓ This reel is on your phone, so the move plays in the workout</div>
    : <div style={{ marginTop: 12 }}>
        <div style={{ fontSize: 13, color: C.sub, lineHeight: 1.45, marginBottom: 8 }}>Want just this move playing in the workout, even with no signal? Save the reel to your phone (in Instagram: share arrow, then Download, or screen-record it), then add it here.</div>
        <AddVideoButton k={k} label="Add this reel from my phone" style={{ ...ghostBtn }} />
      </div>;
}

// Saf's own video for one move (any clip, or one he films): plays whole, on a loop, and beats the reel clip
function MyMoveVideo({ name }) {
  const k = "move:" + name;
  const url = useReelVideo(k);
  return (
    <div style={cardS}>
      <div style={h2S}>YOUR OWN VIDEO</div>
      {url
        ? <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8, gap: 10 }}>
            <div style={{ fontSize: 14, color: C.rest, fontWeight: 700 }}>✓ Your video plays for this move</div>
            <button onClick={() => removeReelVideo(k)} style={{ background: "none", border: "none", color: C.sub, fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: FONT }}>Remove</button>
          </div>
        : <>
            <div style={{ fontSize: 13, color: C.sub, lineHeight: 1.45, margin: "8px 0" }}>Got a short clip of this move (a saved reel, or one you filmed)? Add it and it plays here and in the workout, even with no signal. Trim it to just the move first in Photos.</div>
            <AddVideoButton k={k} label="Add a video for this move" style={{ ...ghostBtn }} />
          </>}
    </div>
  );
}

// bottom sheet showing how to do one exercise
function HowTo({ name, detail, blockReel, onClose, zIndex = 50 }) {
  const [cue, , reel] = EX[name] || ["", "", ""];
  const rk = reel; // only a reel that actually shows this move
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(10,12,16,0.55)", zIndex, display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
      <div onClick={(e) => e.stopPropagation()} style={{ background: C.bg, width: "100%", maxWidth: 560, maxHeight: "92vh", overflowY: "auto", borderRadius: "26px 26px 0 0", padding: "10px 18px 34px", boxSizing: "border-box" }}>
        <div style={{ width: 40, height: 5, borderRadius: 3, background: "#D6D3CB", margin: "4px auto 14px" }} />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
          <div>
            <div style={{ fontSize: 24, fontWeight: 800, color: C.ink, letterSpacing: "-0.02em" }}>{name}</div>
            {detail && <div style={{ fontSize: 15, color: C.work, fontWeight: 700, marginTop: 4 }}>{detail}</div>}
          </div>
          <button onClick={onClose} style={{ background: "#E9E7E1", border: "none", borderRadius: 999, width: 34, height: 34, fontSize: 18, cursor: "pointer", flexShrink: 0 }} aria-label="Close">×</button>
        </div>
        <div style={{ ...cardS, padding: 8, marginTop: 14 }}><Photo name={name} h={210} /></div>
        <LoadHint label={name} style={{ ...cardS, fontSize: 15, fontWeight: 700, color: C.ink }} />
        <div style={{ ...cardS }}>
          <div style={h2S}>HOW TO DO IT</div>
          <div style={{ fontSize: 16, color: C.ink, lineHeight: 1.5, marginTop: 8 }}>{cue}</div>
        </div>
        <MyMoveVideo name={name} />
        {rk && <div style={cardS}><ReelEmbed k={rk} name={name} /><ReelVideoNote k={rk} /></div>}
        <a href={youtube(name)} target="_blank" rel="noreferrer" style={{ ...ghostBtn, display: "block", textAlign: "center", textDecoration: "none", boxSizing: "border-box" }}>▶ Watch a video on YouTube</a>
      </div>
    </div>
  );
}

function Bar({ pct, color = C.work, bg = "#EFEDE7", h = 8 }) {
  return (
    <div style={{ height: h, background: bg, borderRadius: h, overflow: "hidden" }}>
      <div style={{ height: "100%", width: `${clamp(pct, 0, 100)}%`, background: color, borderRadius: h, transition: "width 0.4s" }} />
    </div>
  );
}

function WeightChart({ weights, p }) {
  const W = 320, H = 150, pad = 26;
  const total = Math.max(1, daysBetween(p.startDate, p.targetDate));
  const pts = [...weights].sort((a, b) => (a.date < b.date ? -1 : 1));
  const all = [p.startWeight, p.goalWeight, ...pts.map((w) => w.kg)];
  const hi = Math.ceil(Math.max(...all) + 1), lo = Math.floor(Math.min(...all) - 1);
  const x = (d) => pad + (clamp(daysBetween(p.startDate, d), 0, total) / total) * (W - pad * 2);
  const y = (kg) => pad / 2 + ((hi - kg) / (hi - lo)) * (H - pad);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }} role="img" aria-label="Weight against the target line">
      <line x1={x(p.startDate)} y1={y(p.startWeight)} x2={x(p.targetDate)} y2={y(p.goalWeight)} stroke="#CFCBC2" strokeDasharray="5 5" strokeWidth="2" />
      <text x={pad} y={H - 4} fill={C.faint} fontSize="10">{shortDate(p.startDate)}</text>
      <text x={W - pad} y={H - 4} fill={C.faint} fontSize="10" textAnchor="end">{shortDate(p.targetDate)}</text>
      <text x={2} y={y(hi) + 8} fill={C.faint} fontSize="10">{hi}kg</text>
      <text x={2} y={y(lo)} fill={C.faint} fontSize="10">{lo}kg</text>
      {pts.length > 1 && <polyline points={pts.map((w) => `${x(w.date)},${y(w.kg)}`).join(" ")} fill="none" stroke={C.work} strokeWidth="2.5" strokeLinejoin="round" />}
      {pts.map((w, i) => <circle key={i} cx={x(w.date)} cy={y(w.kg)} r="3.5" fill={C.work} />)}
    </svg>
  );
}

const Icon = ({ d, size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{d}</svg>
);
const ICONS = {
  today: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  progress: <><path d="M4 19V5" /><path d="M4 19h16" /><path d="M8 15l3-4 3 2 4-6" /></>,
  food: <><path d="M7 3v8a2 2 0 0 0 4 0V3" /><path d="M9 11v10" /><path d="M17 3c-2 2-2 6 0 8v10" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" /></>,
};

// ============================================================
//  THE WORKOUT PLAYER: runs itself, only Pause
// ============================================================
function Player({ session, run, voice, onPatch, onFinish }) {
  const [now, setNow] = useState(Date.now());
  const [sheet, setSheet] = useState(null); // exercise name for the how-to sheet
  const lastIdx = useRef(-1), lastSec = useRef(-1), halfSaid = useRef(-1);
  const steps = session.steps, total = session.total;
  const paused = run.pausedAt != null;
  const elapsed = ((paused ? run.pausedAt : now) - run.startedAt - run.pausedMs + run.skipMs) / 1000;
  let idx = steps.findIndex((s) => elapsed < s.start + s.dur);
  if (idx === -1) idx = steps.length;
  const step = steps[idx];
  const left = step ? step.start + step.dur - elapsed : 0;

  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => setNow(Date.now()), 200);
    const onVis = () => { if (!document.hidden) setNow(Date.now()); };
    document.addEventListener("visibilitychange", onVis);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", onVis); };
  }, [paused]);

  // keep the screen on while training
  useEffect(() => {
    let lock = null, alive = true;
    const get = async () => { try { if (!paused && navigator.wakeLock && !document.hidden) lock = await navigator.wakeLock.request("screen"); } catch { /* ignore */ } };
    get();
    const onVis = () => { if (alive && !document.hidden) get(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { alive = false; document.removeEventListener("visibilitychange", onVis); try { lock && lock.release(); } catch { /* ignore */ } };
  }, [paused]);

  // finished
  useEffect(() => { if (idx >= steps.length) { if (voice) say("Workout complete. Great work."); onFinish(); } }, [idx]); // eslint-disable-line

  // coaching: voice on each change, beeps in the last 3 seconds
  useEffect(() => {
    if (!step || paused || document.hidden) return;
    if (idx !== lastIdx.current) {
      lastIdx.current = idx;
      if (voice) {
        if (step.kind === "ready") say(`Get ready. First up, ${step.next.label}. ${step.next.target}.`);
        else if (step.kind === "work") say(`${step.sets > 1 ? `Set ${step.set} of ${step.sets}. ` : ""}${step.label}. ${step.target}.`);
        else if (step.next) say(`Rest, ${Math.round(step.dur)} seconds. ${step.between ? "Next up" : "Then"}, ${step.next.label}.`);
      }
    }
    const sec = Math.ceil(left);
    if (sec !== lastSec.current) {
      lastSec.current = sec;
      if (sec <= 3 && sec >= 1) beep(sec === 1 ? 1100 : 880);
      if (step.kind === "rest" && sec === 10 && step.dur >= 30 && voice) say("10 seconds.");
    }
    if (step.sides && halfSaid.current !== idx && left <= step.dur / 2) { halfSaid.current = idx; if (voice) say("Switch sides."); beep(660, 200); }
  });

  if (!step) return <div style={{ minHeight: "100vh", background: C.ink }} />;

  const shown = step.kind === "work" ? step : step.next;
  const bg = step.kind === "work" ? C.work : step.kind === "rest" ? C.rest : C.ready;
  const exKeys = [...new Set(steps.filter((s) => s.kind === "work").map((s) => `${s.bi}-${s.ii}`))];
  const exNow = shown ? exKeys.indexOf(`${shown.bi}-${shown.ii}`) + 1 : exKeys.length;
  const pct = (elapsed / total) * 100;

  const pause = () => onPatch({ pausedAt: Date.now() });
  const resume = () => { unlockAudio(); onPatch({ pausedMs: run.pausedMs + (Date.now() - run.pausedAt), pausedAt: null }); };
  const skip = () => {
    const extra = Math.max(0, left) * 1000;
    const skipped = step.kind === "work" ? [...(run.skipped || []), idx] : run.skipped || [];
    onPatch({ skipMs: run.skipMs + extra + 50, skipped, pausedMs: run.pausedMs + (Date.now() - run.pausedAt), pausedAt: null });
  };
  const end = () => onFinish(idx);

  const reelKey = shown && (EX[shown.label] || [])[2];

  return (
    <div style={{ position: "fixed", inset: 0, background: bg, color: "#fff", fontFamily: FONT, display: "flex", flexDirection: "column", transition: "background 0.4s", overflow: "hidden" }}>
      <div style={{ maxWidth: 560, width: "100%", margin: "0 auto", flex: 1, display: "flex", flexDirection: "column", padding: "max(14px, env(safe-area-inset-top)) 18px max(18px, env(safe-area-inset-bottom))", boxSizing: "border-box" }}>
        {/* top: progress */}
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 700, opacity: 0.9 }}>
          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginRight: 10 }}>{step.block}</span>
          <span style={{ whiteSpace: "nowrap" }}>{clock(total - elapsed)} left</span>
        </div>
        <div style={{ marginTop: 8 }}><Bar pct={pct} color="#fff" bg="rgba(255,255,255,0.25)" h={6} /></div>
        <div style={{ fontSize: 12, fontWeight: 600, opacity: 0.8, marginTop: 6 }}>Exercise {exNow} of {exKeys.length}</div>

        {/* state label */}
        <div style={{ fontSize: 15, fontWeight: 800, letterSpacing: "0.12em", marginTop: 14, opacity: 0.95 }}>
          {step.kind === "work" ? (step.sets > 1 ? `SET ${step.set} OF ${step.sets}` : step.rounds > 1 ? `ROUND ${step.round} OF ${step.rounds}` : "GO") : step.kind === "rest" ? "REST" : "GET READY"}
        </div>

        {/* the exercise */}
        {shown && (
          <div style={{ marginTop: 10, background: "#fff", borderRadius: 22, padding: 8, position: "relative" }}>
            <Photo name={shown.label} h="min(30vh, 240px)" radius={16} label={step.kind === "work" ? null : "UP NEXT"} />
            {reelKey && (
              <button onClick={() => setSheet(shown)} style={{ position: "absolute", right: 16, bottom: 16, background: C.ink, color: "#fff", border: "none", borderRadius: 999, padding: "8px 14px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: FONT }}>{videoURLs[reelKey] ? "Full reel" : atLabel(shown.label) && !atLabel(shown.label).startsWith("slide") ? `▶ Reel at ${atLabel(shown.label)}` : "▶ Watch the reel"}</button>
            )}
          </div>
        )}
        {shown && (
          <div style={{ marginTop: 14 }}>
            <div style={{ fontSize: "clamp(24px, 7vw, 32px)", fontWeight: 800, letterSpacing: "-0.02em", lineHeight: 1.1 }}>{shown.label}</div>
            <div style={{ fontSize: 18, fontWeight: 700, marginTop: 6, opacity: 0.95 }}>{step.kind !== "work" && shown.sets > 1 ? `Set ${shown.set} of ${shown.sets} · ` : ""}{step.kind !== "work" && shown.rounds > 1 && shown.ii === 0 ? `Round ${shown.round} of ${shown.rounds} · ` : ""}{shown.target}</div>
            {isLoaded(shown.label) && <LoadHint label={shown.label} style={{ fontSize: 16, fontWeight: 800, marginTop: 8 }} />}
            <div style={{ fontSize: 14, marginTop: 8, opacity: 0.88, lineHeight: 1.45 }}>{(EX[shown.label] || [""])[0]}</div>
          </div>
        )}

        {/* timer */}
        <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", minHeight: 90 }}>
          <div style={{ fontSize: "clamp(64px, 20vw, 104px)", fontWeight: 800, fontVariantNumeric: "tabular-nums", letterSpacing: "-0.04em", lineHeight: 1 }}>{clock(left)}</div>
        </div>

        {/* the only button */}
        <div style={{ display: "flex", justifyContent: "center" }}>
          <button onClick={pause} aria-label="Pause" style={{ width: 78, height: 78, borderRadius: "50%", border: "none", background: "#fff", color: bg, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 6px 20px rgba(0,0,0,0.18)" }}>
            <svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1.5" /><rect x="14" y="4" width="4" height="16" rx="1.5" /></svg>
          </button>
        </div>
      </div>

      {/* paused */}
      {paused && (
        <div style={{ position: "absolute", inset: 0, background: "rgba(16,18,22,0.92)", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
          <div style={{ width: "100%", maxWidth: 420, textAlign: "center" }}>
            <div style={{ fontSize: 30, fontWeight: 800 }}>Paused</div>
            <div style={{ fontSize: 15, opacity: 0.75, marginTop: 6 }}>{clock(left)} left on {step.kind === "rest" ? "this rest" : shown ? shown.label : "this step"}</div>
            <button onClick={resume} style={{ ...bigBtn(C.work), marginTop: 26 }}>Resume</button>
            {shown && <button onClick={() => setSheet(shown)} style={{ ...bigBtn("rgba(255,255,255,0.12)"), marginTop: 10, fontSize: 15 }}>How to do {shown.label}</button>}
            <button onClick={skip} style={{ ...bigBtn("rgba(255,255,255,0.12)"), marginTop: 10, fontSize: 15 }}>{step.kind === "rest" ? "Skip the rest" : "Skip this exercise"}</button>
            <button onClick={end} style={{ background: "none", border: "none", color: "rgba(255,255,255,0.6)", fontSize: 14, marginTop: 20, cursor: "pointer", fontFamily: FONT }}>End workout early</button>
          </div>
        </div>
      )}

      {sheet && <div style={{ color: C.ink }}><HowTo name={sheet.label} detail={sheet.target} blockReel={sheet.reel} onClose={() => setSheet(null)} zIndex={80} /></div>}
    </div>
  );
}

// ============================================================
//  APP
// ============================================================
const freshState = () => {
  const today = localDate();
  return {
    profile: { age: null, heightCm: 175, sex: "male", startWeight: 87, goalWeight: 77, startDate: today, targetDate: addMonths(today, 4), length: 60, voice: true },
    weights: [{ date: today, kg: 87 }], log: [], habits: {}, tests: [], deloadNext: false, run: null,
  };
};

export default function App() {
  const [st, setSt] = useState(null);
  const [screen, setScreen] = useState("today");
  const [pick, setPick] = useState(null); // { dayKey, length }
  const [howto, setHowto] = useState(null);
  const [viewLog, setViewLog] = useState(null);
  const [wInput, setWInput] = useState("");
  const [testDraft, setTestDraft] = useState({});
  const [confirmReset, setConfirmReset] = useState(false);
  const [done, setDone] = useState({ feel: null, niggle: null, cals: "", notes: "", kg: {}, kfeel: {} });
  LOADS = (st && st.loads) || {};

  useEffect(() => { const s = storage.get(KEY); setSt(s ? { run: null, ...s, profile: { voice: true, ...s.profile } } : freshState()); }, []);
  // offline: once loaded with signal, the app and every photo are saved on the phone
  useEffect(() => {
    if (!import.meta.env.PROD || !("serviceWorker" in navigator) || !window.caches) return;
    navigator.serviceWorker.register("/sw.js").then(() => navigator.serviceWorker.ready).then(async () => {
      const c = await caches.open(OFFLINE_CACHE);
      const files = [...document.querySelectorAll('script[src], link[rel="stylesheet"][href]')].map((e) => e.src || e.href);
      const urls = ["/", ...files, ...PHOTOS.map(photoSrc)];
      await Promise.all(urls.map((u) => c.match(u, { ignoreVary: true }).then((m) => m || c.add(u)).catch(() => {})));
      // clear out files from older versions of the app
      for (const k of await c.keys()) if (k.url.includes("/assets/") && !files.includes(k.url)) await c.delete(k);
    }).catch(() => {});
  }, []);
  const save = useCallback((u) => setSt((s) => { const n = typeof u === "function" ? u(s) : u; storage.set(KEY, n); return n; }), []);
  const go = (s) => { setScreen(s); window.scrollTo({ top: 0 }); };

  if (!st) return <div style={{ background: C.bg, minHeight: "100vh" }} />;

  const today = localDate();
  const p = st.profile;
  const kg = [...st.weights].sort((a, b) => (a.date < b.date ? -1 : 1)).slice(-1)[0]?.kg || p.startWeight;
  const plan = planFor(p, kg, today);
  const week = Math.max(1, Math.floor(daysBetween(p.startDate, today) / 7) + 1);
  const totalWeeks = Math.max(1, Math.ceil(daysBetween(p.startDate, p.targetDate) / 7));
  const phase = phaseOf(week);
  const lighterWeek = week % 4 === 0;
  const variant = (week - 1) % 3;
  const todayKey = SCHEDULE[parseDate(today).getDay()];
  const cur = { dayKey: todayKey, length: p.length || 60, ...pick };
  const lighter = lighterWeek || st.deloadNext;
  const session = planSession(cur.dayKey, week, variant, cur.length, lighter);
  const isTrain = session.kind === "train";
  const ws = weekStartOf(today);
  const weekCals = st.log.filter((l) => l.date >= ws).reduce((a, l) => a + (Number(l.calories) || 0), 0);
  const todayCals = st.log.filter((l) => l.date === today).reduce((a, l) => a + (Number(l.calories) || 0), 0);
  const habits = st.habits[today] || {};
  const lostSoFar = Math.max(0, p.startWeight - kg);
  const todaysKind = DAYS[todayKey].kind;
  const burnTarget = todaysKind === "train" ? plan.burnTrain : plan.burnRecover;

  const page = { background: C.bg, minHeight: "100vh", color: C.ink, fontFamily: FONT, padding: "max(20px, env(safe-area-inset-top)) 16px 110px" };
  const wrap = { maxWidth: 560, margin: "0 auto" };

  // ---------------- WORKOUT RUNNING ----------------
  if (st.run && !st.run.finished) {
    const r = st.run;
    const rs = planSession(r.dayKey, r.week, r.variant, r.length, r.lighter);
    return (
      <Player session={rs} run={r} voice={p.voice !== false}
        onPatch={(patch) => save((s) => ({ ...s, run: { ...s.run, ...patch } }))}
        onFinish={(endIdx) => save((s) => ({ ...s, run: { ...s.run, finished: true, endIdx: typeof endIdx === "number" ? endIdx : rs.steps.length, endedAt: Date.now() } }))} />
    );
  }

  // ---------------- WORKOUT DONE: check-in ----------------
  if (st.run && st.run.finished) {
    const r = st.run;
    const rs = planSession(r.dayKey, r.week, r.variant, r.length, r.lighter);
    const skipped = new Set(r.skipped || []);
    const status = {};
    rs.steps.forEach((s, i) => {
      if (s.kind !== "work") return;
      const k = `${s.bi}-${s.ii}`;
      const ok = i < r.endIdx && !skipped.has(i);
      status[k] = status[k] || { did: 0, all: 0 };
      status[k].all++; if (ok) status[k].did++;
    });
    const items = Object.values(status);
    const fullDone = items.filter((x) => x.did === x.all).length;
    const minutes = Math.round((Math.min(r.endedAt, Date.now()) - r.startedAt - r.pausedMs) / 60000);
    const weighted = [];
    rs.blocks.forEach((b, bi) => b.items.forEach((it, ii) => { const k = `${bi}-${ii}`; if (isLoaded(it.label, it.detail) && status[k] && status[k].did > 0) weighted.push({ k, label: it.label, detail: it.detail || "" }); }));
    const seen = new Set();
    const weightedUnique = weighted.filter((w) => (seen.has(w.label) ? false : (seen.add(w.label), true)));
    const ready = done.feel && done.niggle;
    const submit = () => {
      const actuals = {};
      Object.entries(status).forEach(([k, v]) => { actuals[k] = { done: v.did === 0 ? "incomplete" : "complete", value: v.did > 0 && v.did < v.all ? `${v.did} of ${v.all} sets` : "" }; });
      const used = {}; // move -> kg actually used: typed, or the suggestion if left blank
      weightedUnique.forEach((w) => { const a = loadAdvice(w.label); const v = Number(done.kg[w.label]) || (a ? a.next : 0); if (v > 0) used[w.label] = v; });
      weighted.forEach((w) => { const v = used[w.label]; if (v) actuals[w.k] = { ...(actuals[w.k] || {}), value: kgTxt(v) }; });
      const loads = { ...(st.loads || {}) };
      Object.entries(used).forEach(([label, kg]) => { loads[label] = [...(loads[label] || []), { date: today, kg, feel: done.kfeel[label] || null }].slice(-20); });
      const snapshot = rs.blocks.map((b) => ({ name: b.name, items: b.items.map((it) => ({ label: it.label, detail: it.detail || "" })) }));
      const problem = done.feel === "brutal" || done.niggle === "tweaked";
      save((s) => ({
        ...s, run: null, loads,
        deloadNext: problem ? true : rs.kind === "train" ? false : s.deloadNext,
        log: [...s.log, { date: today, key: rs.key, title: rs.title, kind: rs.kind, variant: r.variant, length: r.length, minutes,
          feel: done.feel, niggle: done.niggle, notes: done.notes, calories: Number(done.cals) || 0, actuals, blocks: snapshot }].slice(-300),
      }));
      setDone({ feel: null, niggle: null, cals: "", notes: "", kg: {}, kfeel: {} }); setPick(null); go("today");
    };
    const Choice = ({ q, opts, val, set }) => (
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 10 }}>{q}</div>
        <div style={{ display: "flex", gap: 8 }}>
          {opts.map((o) => <button key={o.v} onClick={() => set(o.v)} style={{ flex: 1, padding: "14px 6px", borderRadius: 14, cursor: "pointer", fontSize: 14, fontWeight: 700, fontFamily: FONT,
            border: val === o.v ? `2px solid ${o.c}` : `1px solid ${C.line}`, background: val === o.v ? `${o.c}14` : C.card, color: val === o.v ? o.c : C.ink }}>{o.label}</button>)}
        </div>
      </div>
    );
    return (
      <div style={page}><div style={wrap}>
        <div style={{ textAlign: "center", padding: "18px 0 8px" }}>
          <div style={{ fontSize: 54 }}>🔥</div>
          <h1 style={{ fontSize: 30, fontWeight: 800, margin: "6px 0 4px", letterSpacing: "-0.02em" }}>Workout done</h1>
          <div style={{ fontSize: 15, color: C.sub }}>{rs.title} · {minutes} min · {fullDone} of {items.length} exercises done in full</div>
        </div>
        <div style={{ ...cardS, marginTop: 14 }}>
          {weightedUnique.length > 0 && (
            <div style={{ marginBottom: 20 }}>
              <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>Weight you used</div>
              <div style={{ fontSize: 13, color: C.sub, marginBottom: 10 }}>Leave the kg blank if it was the weight shown. Tap how it felt: two "Easy"s in a row at the same weight and the app tells you to go heavier.</div>
              {weightedUnique.map((w) => {
                const a = loadAdvice(w.label);
                return (
                  <div key={w.label} style={{ padding: "10px 0", borderTop: `1px solid ${C.line}` }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                      <span style={{ fontSize: 15, fontWeight: 600 }}>{w.label}{a && <span style={{ display: "block", color: C.faint, fontSize: 12, fontWeight: 500 }}>{a.next > a.last ? `suggested ${kgTxt(a.next)}` : `last time ${kgTxt(a.last)}`}</span>}</span>
                      <input type="number" inputMode="decimal" value={done.kg[w.label] || ""} onChange={(e) => setDone((d) => ({ ...d, kg: { ...d.kg, [w.label]: e.target.value } }))} placeholder={a ? String(Math.round(a.next * 10) / 10) : "kg"} style={{ ...inpS, width: 80, textAlign: "center" }} />
                    </div>
                    <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                      {[["easy", "Easy", C.rest], ["ok", "OK", C.ready], ["hard", "Hard", C.red]].map(([v, t, c]) => (
                        <button key={v} onClick={() => setDone((d) => ({ ...d, kfeel: { ...d.kfeel, [w.label]: d.kfeel[w.label] === v ? null : v } }))} style={{ flex: 1, padding: "7px 4px", borderRadius: 10, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: FONT,
                          border: done.kfeel[w.label] === v ? `2px solid ${c}` : `1px solid ${C.line}`, background: done.kfeel[w.label] === v ? `${c}14` : C.card, color: done.kfeel[w.label] === v ? c : C.ink }}>{t}</button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <Choice q="How did it feel?" val={done.feel} set={(v) => setDone((d) => ({ ...d, feel: v }))} opts={[{ v: "easy", label: "Too easy", c: C.rest }, { v: "right", label: "Just right", c: C.ready }, { v: "brutal", label: "Brutal", c: C.red }]} />
          <Choice q="Any niggles?" val={done.niggle} set={(v) => setDone((d) => ({ ...d, niggle: v }))} opts={[{ v: "good", label: "All good", c: C.rest }, { v: "tweaked", label: "Tweaked something", c: C.red }]} />
          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 16, fontWeight: 700 }}>Active calories</div>
            <div style={{ fontSize: 13, color: C.sub, margin: "2px 0 10px" }}>From your Watch: Active, not Total.</div>
            <input type="number" inputMode="numeric" value={done.cals} onChange={(e) => setDone((d) => ({ ...d, cals: e.target.value }))} placeholder="e.g. 520" style={{ ...inpS, width: 140 }} />
          </div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 10 }}>What worked? What didn't?</div>
            <textarea value={done.notes} onChange={(e) => setDone((d) => ({ ...d, notes: e.target.value }))} rows={3} placeholder="Optional" style={{ ...inpS, width: "100%", lineHeight: 1.5, resize: "vertical" }} />
          </div>
        </div>
        {(done.feel === "brutal" || done.niggle === "tweaked") && <p style={{ textAlign: "center", color: C.amber, fontSize: 14, margin: "0 0 12px" }}>Next session will be one set lighter everywhere.</p>}
        <button disabled={!ready} onClick={submit} style={{ ...bigBtn(ready ? C.ink : "#D9D6CF"), cursor: ready ? "pointer" : "not-allowed" }}>Save workout</button>
      </div></div>
    );
  }

  const nav = (
    <div style={{ position: "fixed", left: 0, right: 0, bottom: 0, background: "rgba(255,255,255,0.94)", backdropFilter: "blur(12px)", borderTop: `1px solid ${C.line}`, zIndex: 10, paddingBottom: "env(safe-area-inset-bottom)" }}>
      <div style={{ ...wrap, display: "flex" }}>
        {[["today", "Today"], ["progress", "Progress"], ["food", "Food"], ["settings", "Settings"]].map(([k, t]) => (
          <button key={k} onClick={() => go(k)} style={{ flex: 1, padding: "10px 4px 12px", background: "none", border: "none", cursor: "pointer", fontFamily: FONT,
            color: screen === k ? C.work : C.faint, display: "flex", flexDirection: "column", alignItems: "center", gap: 3, fontSize: 11, fontWeight: 700 }}>
            <Icon d={ICONS[k]} />{t}
          </button>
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
  const start = () => {
    unlockAudio();
    if (p.voice !== false) say("Let's go.");
    save((s) => ({ ...s, run: { dayKey: cur.dayKey, week, variant, length: cur.length, lighter, startedAt: Date.now(), pausedAt: null, pausedMs: 0, skipMs: 0, skipped: [] } }));
  };

  // ---------------- TODAY ----------------
  if (screen === "today") {
    const hour = new Date().getHours();
    const hello = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
    const days = Array.from({ length: 7 }, (_, i) => addDays(ws, i));
    const selDate = days.find((d) => SCHEDULE[parseDate(d).getDay()] === cur.dayKey) || today;
    const heroBg = isTrain ? `linear-gradient(145deg, ${C.work} 0%, #FF8A3D 100%)` : `linear-gradient(145deg, ${C.recover} 0%, #34C38F 100%)`;
    const mins = Math.round(session.total / 60);
    const tags = [...new Set(session.blocks.map((b) => b.tag))];
    const habitList = [["hang", "Dead hang", "2 x 30-60 seconds"], ["hips", "Hip routine", "the warm-up counts"], ["steps", "10,000 steps", "the easy calorie burner"]];
    if (todaysKind === "recover") habitList.unshift(["walk", "Easy walk", DAYS[todayKey].walk]);
    return (
      <div style={page}><div style={wrap}>
        <div style={{ fontSize: 14, color: C.sub, fontWeight: 600 }}>{prettyDate(today)}</div>
        <h1 style={{ fontSize: 32, fontWeight: 800, margin: "2px 0 2px", letterSpacing: "-0.03em" }}>{hello}</h1>
        <div style={{ fontSize: 14, color: C.sub, marginBottom: 16 }}>Week {week} of {totalWeeks} · {PHASES[phase]}{lighterWeek ? " · lighter week" : stepOf(week) ? ` · step-up ${stepOf(week)}: +${stepOf(week)} rep${stepOf(week) > 1 ? "s" : ""}, +${5 * stepOf(week)}s holds` : ""}</div>

        {/* the week */}
        <div style={{ display: "flex", gap: 6, marginBottom: 16 }}>
          {days.map((d) => {
            const k = SCHEDULE[parseDate(d).getDay()];
            const sel = d === selDate, isToday = d === today, logged = st.log.some((l) => l.date === d);
            return (
              <button key={d} onClick={() => setPick((x) => ({ ...x, dayKey: k }))} style={{ flex: 1, padding: "8px 0 7px", borderRadius: 14, cursor: "pointer", fontFamily: FONT,
                border: isToday && !sel ? `2px solid ${C.work}` : "2px solid transparent", background: sel ? C.ink : C.card, color: sel ? "#fff" : C.ink }}>
                <div style={{ fontSize: 11, fontWeight: 700, opacity: 0.7 }}>{parseDate(d).toLocaleDateString(undefined, { weekday: "narrow" })}</div>
                <div style={{ fontSize: 16, fontWeight: 800, marginTop: 1 }}>{parseDate(d).getDate()}</div>
                <div style={{ height: 6, display: "flex", justifyContent: "center", marginTop: 3 }}>
                  {logged ? <span style={{ width: 6, height: 6, borderRadius: 3, background: C.rest }} /> : <span style={{ width: 6, height: 6, borderRadius: 3, background: DAYS[k].kind === "train" ? (sel ? "rgba(255,255,255,0.35)" : "#E2DFD8") : "transparent", border: DAYS[k].kind === "train" ? "none" : `1.5px solid ${sel ? "rgba(255,255,255,0.5)" : "#D6D3CB"}`, boxSizing: "border-box" }} />}
                </div>
              </button>
            );
          })}
        </div>

        {/* hero: today's session */}
        <div style={{ background: heroBg, borderRadius: 26, padding: 20, color: "#fff", marginBottom: 14, boxShadow: "0 10px 30px rgba(255,90,31,0.18)" }}>
          <div style={{ fontSize: 13, fontWeight: 800, letterSpacing: "0.08em", opacity: 0.92 }}>
            {selDate === today ? "TODAY" : shortDate(selDate).toUpperCase()} · {isTrain ? "TRAINING" : "LIGHT RECOVERY"} · {mins} MIN
          </div>
          <div style={{ fontSize: 30, fontWeight: 800, letterSpacing: "-0.02em", marginTop: 6, lineHeight: 1.1 }}>{session.title}</div>
          <div style={{ fontSize: 15, marginTop: 8, opacity: 0.95, lineHeight: 1.45 }}>{session.focus}</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 12 }}>
            {tags.map((t) => <span key={t} style={{ background: "rgba(255,255,255,0.2)", borderRadius: 999, padding: "5px 11px", fontSize: 12, fontWeight: 700 }}>{t}</span>)}
          </div>
          {session.walk && <div style={{ fontSize: 14, marginTop: 12, fontWeight: 600 }}>Plus: {session.walk} (any time in the day)</div>}
          {st.deloadNext && <div style={{ background: "rgba(0,0,0,0.15)", borderRadius: 12, padding: "9px 12px", fontSize: 13, marginTop: 12, fontWeight: 600 }}>Easier today: you said last time was rough, so it's one set lighter.</div>}
          {isTrain && (
            <div style={{ display: "flex", gap: 4, background: "rgba(0,0,0,0.14)", borderRadius: 14, padding: 4, marginTop: 14 }}>
              {[45, 60].map((m) => <button key={m} onClick={() => setPick((x) => ({ ...x, length: m }))} style={seg(cur.length === m)}>{m} min</button>)}
            </div>
          )}
          <button onClick={start} style={{ ...bigBtn("#fff", C.ink), marginTop: 14, display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15a1 1 0 0 0 1.5.87l12-7.5a1 1 0 0 0 0-1.74l-12-7.5A1 1 0 0 0 7 4.5z" /></svg>
            Start workout
          </button>
          <div style={{ fontSize: 12, textAlign: "center", marginTop: 10, opacity: 0.9 }}>On your Watch, start "{session.watch}"</div>
        </div>

        {/* what you'll do */}
        <div style={{ ...cardS, padding: "16px 16px 6px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <div style={{ fontSize: 19, fontWeight: 800 }}>What you'll do</div>
            <div style={{ fontSize: 12, color: C.faint }}>tap any move to see it</div>
          </div>
          {session.blocks.map((b, bi) => (
            <div key={bi} style={{ marginTop: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
                <div style={{ fontSize: 13, fontWeight: 800, color: C.work, letterSpacing: "0.04em" }}>{b.name.toUpperCase()}</div>
                {b.rounds > 1 && <div style={{ fontSize: 12, color: C.sub, fontWeight: 700, whiteSpace: "nowrap" }}>{b.rounds} rounds</div>}
              </div>
              {b.note && <div style={{ fontSize: 13, color: C.sub, marginTop: 3, lineHeight: 1.4 }}>{b.note}</div>}
              {b.items.map((it, ii) => {
                const circuit = !!b.rounds;
                const det = circuit || it.type === "time" ? it.detail : it.detail;
                return (
                  <button key={ii} onClick={() => setHowto({ name: it.label, detail: det, blockReel: b.reel })} style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", background: "none", border: "none",
                    padding: "9px 0", cursor: "pointer", textAlign: "left", fontFamily: FONT, borderBottom: ii === b.items.length - 1 ? "none" : `1px solid ${C.line}` }}>
                    <Thumb name={it.label} />
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: "block", fontSize: 16, fontWeight: 700, color: C.ink }}>{it.label}</span>
                      <span style={{ display: "block", fontSize: 13, color: C.sub, marginTop: 2 }}>{det}</span>
                    </span>
                    {(EX[it.label] || [])[2] && <span style={{ fontSize: 11, fontWeight: 800, color: C.work, background: C.soft, borderRadius: 8, padding: "3px 7px" }}>REEL</span>}
                    <span style={{ color: C.faint, fontSize: 20 }}>›</span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {/* numbers */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 14 }}>
          {[["Burn", fmtN(todayCals), `of ${fmtN(burnTarget)}`, (todayCals / burnTarget) * 100], ["Eat", `~${fmtN(plan.eat)}`, "kcal", null], ["Protein", `${plan.protein}g`, "or more", null]].map(([t, v, sub, pct]) => (
            <div key={t} style={{ ...cardS, padding: 14, marginBottom: 0 }}>
              <div style={{ fontSize: 12, color: C.sub, fontWeight: 700 }}>{t}</div>
              <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4, letterSpacing: "-0.02em" }}>{v}</div>
              <div style={{ fontSize: 12, color: C.faint, marginBottom: pct != null ? 8 : 0 }}>{sub}</div>
              {pct != null && <Bar pct={pct} h={6} />}
            </div>
          ))}
        </div>
        {plan.ageMissing && <div style={{ fontSize: 13, color: C.amber, margin: "-4px 4px 14px" }}>Add your age in Settings to sharpen these numbers.</div>}

        {/* every day */}
        <div style={cardS}>
          <div style={{ fontSize: 19, fontWeight: 800, marginBottom: 6 }}>Every day</div>
          {habitList.map(([k, t, sub], i) => (
            <button key={k} onClick={() => toggleHabit(k)} style={{ display: "flex", alignItems: "center", gap: 14, width: "100%", background: "none", border: "none", padding: "11px 0", cursor: "pointer", textAlign: "left", fontFamily: FONT, borderTop: i === 0 ? "none" : `1px solid ${C.line}` }}>
              <span style={{ width: 28, height: 28, borderRadius: 9, border: habits[k] ? "none" : `2px solid #D6D3CB`, background: habits[k] ? C.rest : "transparent", color: "#fff", fontWeight: 800, fontSize: 15, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{habits[k] ? "✓" : ""}</span>
              <span>
                <span style={{ display: "block", fontSize: 16, fontWeight: 700, color: habits[k] ? C.faint : C.ink, textDecoration: habits[k] ? "line-through" : "none" }}>{t}</span>
                <span style={{ display: "block", fontSize: 13, color: C.sub }}>{sub}</span>
              </span>
            </button>
          ))}
        </div>

        {/* week burn + weight */}
        <div style={cardS}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <div style={{ fontSize: 19, fontWeight: 800 }}>This week's burn</div>
            <div style={{ fontSize: 13, color: C.sub }}>Mon-Sun</div>
          </div>
          <div style={{ fontSize: 26, fontWeight: 800, margin: "8px 0", letterSpacing: "-0.02em" }}>{fmtN(weekCals)} <span style={{ fontSize: 15, color: C.faint, fontWeight: 600 }}>/ {fmtN(plan.weekly)} kcal</span></div>
          <Bar pct={(weekCals / plan.weekly) * 100} />
          <div style={{ fontSize: 13, color: weekCals >= plan.weekly ? C.rest : C.sub, marginTop: 8 }}>{weekCals >= plan.weekly ? "Weekly target hit" : `${fmtN(plan.weekly - weekCals)} kcal to go`}</div>
        </div>
        <div style={cardS}>
          <div style={{ fontSize: 19, fontWeight: 800 }}>Weight</div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10, margin: "8px 0", flexWrap: "wrap" }}>
            <span style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-0.02em" }}>{kg}kg</span>
            <span style={{ fontSize: 14, color: C.sub }}>goal {p.goalWeight}kg · {plan.toLose.toFixed(1)}kg to go</span>
          </div>
          <Bar pct={(lostSoFar / Math.max(0.1, p.startWeight - p.goalWeight)) * 100} color={C.rest} />
          <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
            <input type="number" inputMode="decimal" value={wInput} onChange={(e) => setWInput(e.target.value)} placeholder="Today's weight (kg)" style={{ ...inpS, flex: 1 }} />
            <button onClick={logWeight} style={{ background: C.ink, color: "#fff", border: "none", borderRadius: 12, padding: "0 20px", fontWeight: 700, cursor: "pointer", fontSize: 15, fontFamily: FONT }}>Log</button>
          </div>
        </div>
      </div>
      {howto && <HowTo {...howto} onClose={() => setHowto(null)} />}
      {nav}</div>
    );
  }

  // ---------------- PROGRESS ----------------
  if (screen === "progress") {
    const last = st.tests.slice(-1)[0];
    const score = last ? Object.values(last.results).filter(Boolean).length : null;
    const feelC = { easy: C.rest, right: C.ready, brutal: C.red };
    const feelT = { easy: "Too easy", right: "Just right", brutal: "Brutal" };
    const weeks = [3, 2, 1, 0].map((i) => { const from = addDays(ws, -7 * i), to = addDays(from, 7); return { from, total: st.log.filter((l) => l.date >= from && l.date < to).reduce((a, l) => a + (Number(l.calories) || 0), 0) }; });
    return (
      <div style={page}><div style={wrap}>
        <h1 style={{ fontSize: 32, fontWeight: 800, margin: "4px 0 16px", letterSpacing: "-0.03em" }}>Progress</h1>
        <WeekSummary st={st} ws={ws} plan={plan} />
        <div style={cardS}>
          <div style={{ fontSize: 19, fontWeight: 800 }}>Weight</div>
          <div style={{ fontSize: 14, color: C.sub, margin: "2px 0 10px" }}>{lostSoFar.toFixed(1)}kg down · {plan.toLose.toFixed(1)}kg to go · dashed line is the target pace</div>
          <WeightChart weights={st.weights} p={p} />
        </div>
        <div style={cardS}>
          <div style={{ fontSize: 19, fontWeight: 800, marginBottom: 4 }}>Weekly burn</div>
          {weeks.map((w) => (
            <div key={w.from} style={{ marginTop: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: C.sub, marginBottom: 5 }}><span>Week of {shortDate(w.from)}</span><span>{fmtN(w.total)} / {fmtN(plan.weekly)}</span></div>
              <Bar pct={(w.total / plan.weekly) * 100} color={w.total >= plan.weekly ? C.rest : C.work} />
            </div>
          ))}
        </div>
        {Object.keys(st.loads || {}).length > 0 && (
          <div style={cardS}>
            <div style={{ fontSize: 19, fontWeight: 800, marginBottom: 4 }}>Your weights</div>
            {Object.entries(st.loads).sort((a, b) => a[0].localeCompare(b[0])).map(([label, h]) => {
              const a = loadAdvice(label), first = h[0].kg, best = Math.max(...h.map((x) => x.kg));
              return (
                <div key={label} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10, padding: "9px 0", borderTop: `1px solid ${C.line}` }}>
                  <span style={{ fontSize: 15, fontWeight: 600 }}>{label}<span style={{ display: "block", fontSize: 12, color: C.sub, fontWeight: 500 }}>{h.length} logged · started {kgTxt(first)} · best {kgTxt(best)}</span></span>
                  <span style={{ fontSize: 15, fontWeight: 800, color: a.next > a.last ? C.rest : C.ink, whiteSpace: "nowrap" }}>{a.next > a.last ? `⬆ ${kgTxt(a.next)}` : kgTxt(a.last)}</span>
                </div>
              );
            })}
          </div>
        )}
        <div style={cardS}>
          <div style={{ fontSize: 19, fontWeight: 800 }}>10 fitness tests</div>
          <div style={{ fontSize: 30, fontWeight: 800, margin: "6px 0 2px" }}>{score == null ? "Not taken yet" : `${score} / 10`}</div>
          {last && <div style={{ fontSize: 13, color: C.sub }}>Last taken {shortDate(last.date)}</div>}
          <button onClick={() => { setTestDraft(last ? { ...last.results } : {}); go("tests"); }} style={{ ...ghostBtn, marginTop: 12 }}>Take the tests (once a month)</button>
        </div>
        <div style={cardS}>
          <div style={{ fontSize: 19, fontWeight: 800 }}>Past workouts</div>
          {st.log.length === 0 && <div style={{ fontSize: 14, color: C.sub, marginTop: 8 }}>Your workouts will show here.</div>}
          {[...st.log].reverse().slice(0, 30).map((l, i) => (
            <button key={i} onClick={() => { setViewLog(l); go("detail"); }} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%", gap: 10, background: "none", border: "none",
              borderTop: i === 0 ? "none" : `1px solid ${C.line}`, padding: "12px 0", cursor: "pointer", textAlign: "left", fontFamily: FONT }}>
              <span>
                <span style={{ display: "block", fontSize: 16, fontWeight: 700, color: C.ink }}>{l.title}</span>
                <span style={{ display: "block", fontSize: 13, color: C.sub }}>{shortDate(l.date)}{l.minutes ? ` · ${l.minutes} min` : ""}{l.calories ? ` · ${l.calories} kcal` : ""}{l.niggle === "tweaked" ? " · niggle" : ""}</span>
              </span>
              <span style={{ fontSize: 12, fontWeight: 800, color: feelC[l.feel] || C.sub, whiteSpace: "nowrap" }}>{feelT[l.feel] || ""} ›</span>
            </button>
          ))}
        </div>
      </div>{nav}</div>
    );
  }

  // ---------------- PAST WORKOUT ----------------
  if (screen === "detail" && viewLog) {
    const l = viewLog;
    return (
      <div style={page}><div style={wrap}>
        <button onClick={() => go("progress")} style={{ background: "none", border: "none", color: C.work, fontSize: 15, fontWeight: 700, cursor: "pointer", padding: 0, fontFamily: FONT }}>‹ Progress</button>
        <h1 style={{ fontSize: 28, fontWeight: 800, margin: "10px 0 4px", letterSpacing: "-0.02em" }}>{l.title}</h1>
        <div style={{ fontSize: 14, color: C.sub, marginBottom: 16 }}>{prettyDate(l.date)}{l.minutes ? ` · ${l.minutes} min` : ""}{l.calories ? ` · ${l.calories} kcal` : ""}</div>
        {l.notes && <div style={{ ...cardS, fontSize: 15, lineHeight: 1.5, whiteSpace: "pre-wrap" }}>{l.notes}</div>}
        {(l.blocks || []).map((b, bi) => (
          <div key={bi} style={cardS}>
            <div style={{ fontSize: 13, fontWeight: 800, color: C.work, letterSpacing: "0.04em", marginBottom: 6 }}>{b.name.toUpperCase()}</div>
            {b.items.map((it, ii) => {
              const rec = (l.actuals || {})[`${bi}-${ii}`] || {};
              return (
                <div key={ii} style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "8px 0", borderTop: ii === 0 ? "none" : `1px solid ${C.line}` }}>
                  <span style={{ fontSize: 15 }}>{it.label} <span style={{ color: C.faint, fontSize: 13 }}>{it.detail}</span>
                    {rec.value && <span style={{ display: "block", color: C.sub, fontSize: 13 }}>{rec.value}</span>}</span>
                  <span style={{ fontSize: 12, fontWeight: 800, color: rec.done === "complete" ? C.rest : rec.done === "incomplete" ? C.red : C.faint, whiteSpace: "nowrap" }}>
                    {rec.done === "complete" ? "Done" : rec.done === "incomplete" ? "Skipped" : ""}</span>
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
      <div style={page}><div style={wrap}>
        <button onClick={() => go("progress")} style={{ background: "none", border: "none", color: C.work, fontSize: 15, fontWeight: 700, cursor: "pointer", padding: 0, fontFamily: FONT }}>‹ Progress</button>
        <h1 style={{ fontSize: 28, fontWeight: 800, margin: "10px 0 4px", letterSpacing: "-0.02em" }}>10 fitness tests</h1>
        <p style={{ color: C.sub, fontSize: 15, margin: "0 0 14px", lineHeight: 1.5 }}>From your saves. Once a month, spread over a few days. Tick the ones you pass.</p>
        <div style={cardS}>
          {TESTS.map((t, i) => (
            <button key={i} onClick={() => setTestDraft((d) => ({ ...d, [i]: !d[i] }))} style={{ display: "flex", alignItems: "center", gap: 14, width: "100%", background: "none", border: "none",
              borderTop: i === 0 ? "none" : `1px solid ${C.line}`, padding: "12px 0", cursor: "pointer", textAlign: "left", fontFamily: FONT }}>
              <span style={{ width: 28, height: 28, borderRadius: 9, border: testDraft[i] ? "none" : "2px solid #D6D3CB", background: testDraft[i] ? C.rest : "transparent", color: "#fff", fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{testDraft[i] ? "✓" : ""}</span>
              <span style={{ fontSize: 15, color: C.ink }}>{t}</span>
            </button>
          ))}
        </div>
        <div style={cardS}><ReelEmbed k="tests" /></div>
        <button onClick={() => { save((s) => ({ ...s, tests: [...s.tests, { date: today, results: testDraft }] })); go("progress"); }} style={bigBtn()}>Save · {passed} of 10</button>
      </div></div>
    );
  }

  // ---------------- FOOD ----------------
  if (screen === "food") {
    return (
      <div style={page}><div style={wrap}>
        <h1 style={{ fontSize: 32, fontWeight: 800, margin: "4px 0 16px", letterSpacing: "-0.03em" }}>Food</h1>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
          <div style={{ ...cardS, marginBottom: 0 }}><div style={{ fontSize: 13, color: C.sub, fontWeight: 700 }}>Eat each day</div><div style={{ fontSize: 30, fontWeight: 800 }}>~{fmtN(plan.eat)}</div><div style={{ fontSize: 13, color: C.faint }}>kcal</div></div>
          <div style={{ ...cardS, marginBottom: 0 }}><div style={{ fontSize: 13, color: C.sub, fontWeight: 700 }}>Protein</div><div style={{ fontSize: 30, fontWeight: 800, color: C.work }}>{plan.protein}g</div><div style={{ fontSize: 13, color: C.faint }}>or more</div></div>
        </div>
        <div style={{ ...cardS, fontSize: 14, color: C.sub, lineHeight: 1.55 }}>
          Built to lose {plan.toLose.toFixed(1)}kg in {plan.daysLeft} days: about {fmtN(plan.deficit)} kcal a day less than you use, from food and training together. Never below your resting burn ({fmtN(plan.bmr)} kcal).
          {plan.capped && <span style={{ color: C.amber }}> Your timeline would need more than a 1,000 kcal daily gap, so it's capped for safety. Move the target date in Settings.</span>}
        </div>
        <div style={cardS}>
          <div style={{ fontSize: 19, fontWeight: 800, marginBottom: 6 }}>Rules from your saves</div>
          {FOOD_RULES.map((t, i) => <div key={i} style={{ fontSize: 15, lineHeight: 1.45, padding: "7px 0", borderTop: i === 0 ? "none" : `1px solid ${C.line}` }}>{t}</div>)}
        </div>
        <div style={cardS}>
          <div style={{ fontSize: 19, fontWeight: 800, marginBottom: 6 }}>Meal ideas you saved</div>
          {MEALS.map(([n, d, who], i) => (
            <div key={i} style={{ padding: "10px 0", borderTop: i === 0 ? "none" : `1px solid ${C.line}` }}>
              <div style={{ fontSize: 16, fontWeight: 700 }}>{n}</div>
              <div style={{ fontSize: 13, color: C.sub }}>{d} · {who}</div>
            </div>
          ))}
          <div style={{ fontSize: 13, color: C.faint, marginTop: 8 }}>Full recipes are in the original posts in your Instagram saves.</div>
        </div>
      </div>{nav}</div>
    );
  }

  // ---------------- SETTINGS ----------------
  const setP = (patch) => save((s) => ({ ...s, profile: { ...s.profile, ...patch } }));
  const num = (v) => (v === "" ? null : Number(v));
  const row = (label, el, first) => (
    <div style={{ padding: "12px 0", borderTop: first ? "none" : `1px solid ${C.line}`, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
      <span style={{ fontSize: 16 }}>{label}</span>{el}
    </div>
  );
  const pill = (on) => ({ padding: "8px 14px", borderRadius: 999, border: on ? "none" : `1px solid ${C.line}`, background: on ? C.ink : C.card, color: on ? "#fff" : C.ink, fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: FONT });
  const ftIn = `${Math.floor(p.heightCm / 30.48)}ft ${Math.round((p.heightCm / 2.54) % 12)}in`;
  return (
    <div style={page}><div style={wrap}>
      <h1 style={{ fontSize: 32, fontWeight: 800, margin: "4px 0 16px", letterSpacing: "-0.03em" }}>Settings</h1>
      <div style={cardS}>
        <div style={h2S}>YOU</div>
        {row("Age", <input type="number" inputMode="numeric" value={p.age ?? ""} onChange={(e) => setP({ age: num(e.target.value) })} placeholder="Add" style={{ ...inpS, width: 100, textAlign: "center" }} />, true)}
        {row(`Height in cm (${ftIn})`, <input type="number" inputMode="numeric" value={p.heightCm} onChange={(e) => setP({ heightCm: num(e.target.value) || 175 })} style={{ ...inpS, width: 100, textAlign: "center" }} />)}
        {row("Sex", <div style={{ display: "flex", gap: 6 }}>{["male", "female"].map((x) => <button key={x} onClick={() => setP({ sex: x })} style={pill(p.sex === x)}>{x}</button>)}</div>)}
      </div>
      <div style={cardS}>
        <div style={h2S}>GOAL</div>
        {row("Start weight (kg)", <input type="number" inputMode="decimal" value={p.startWeight} onChange={(e) => setP({ startWeight: num(e.target.value) || 87 })} style={{ ...inpS, width: 100, textAlign: "center" }} />, true)}
        {row("Goal weight (kg)", <input type="number" inputMode="decimal" value={p.goalWeight} onChange={(e) => setP({ goalWeight: num(e.target.value) || 77 })} style={{ ...inpS, width: 100, textAlign: "center" }} />)}
        {row("Start date", <input type="date" value={p.startDate} onChange={(e) => e.target.value && setP({ startDate: e.target.value })} style={{ ...inpS, width: 170 }} />)}
        {row("Target date", <input type="date" value={p.targetDate} onChange={(e) => e.target.value && setP({ targetDate: e.target.value })} style={{ ...inpS, width: 170 }} />)}
      </div>
      <div style={cardS}>
        <div style={h2S}>WORKOUTS</div>
        {row("Usual length", <div style={{ display: "flex", gap: 6 }}>{[45, 60].map((m) => <button key={m} onClick={() => setP({ length: m })} style={pill((p.length || 60) === m)}>{m} min</button>)}</div>, true)}
        {row("Voice coaching", <div style={{ display: "flex", gap: 6 }}>{[[true, "On"], [false, "Off"]].map(([v, t]) => <button key={t} onClick={() => setP({ voice: v })} style={pill((p.voice !== false) === v)}>{t}</button>)}</div>)}
      </div>
      <ReelVideos />
      <div style={cardS}>
        <div style={h2S}>YOUR NUMBERS</div>
        <div style={{ fontSize: 15, lineHeight: 1.8, marginTop: 8 }}>
          Resting burn: {fmtN(plan.bmr)} kcal<br />Eat: ~{fmtN(plan.eat)} kcal, {plan.protein}g protein<br />
          Burn: {plan.burnTrain} on training days, {plan.burnRecover} on recovery days (Active)<br />Weekly burn target: {fmtN(plan.weekly)} kcal
        </div>
      </div>
      <div style={cardS}>
        <div style={h2S}>RESET</div>
        <div style={{ fontSize: 14, color: C.sub, margin: "8px 0 12px" }}>Clears all workouts, weights, habits and tests on this phone.</div>
        {!confirmReset
          ? <button onClick={() => setConfirmReset(true)} style={ghostBtn}>Reset everything</button>
          : <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => { save(freshState()); setConfirmReset(false); go("today"); }} style={{ ...ghostBtn, color: C.red, borderColor: C.red }}>Yes, clear it all</button>
              <button onClick={() => setConfirmReset(false)} style={ghostBtn}>Cancel</button>
            </div>}
      </div>
    </div>{nav}</div>
  );
}
