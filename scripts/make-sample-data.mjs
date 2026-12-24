// Writes data/sample-workouts.csv. Seeded, so every run gives the same made-up data.
import { writeFileSync } from "node:fs";

let seed = 42;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const people = [
  { name: "Maya Chen", unit: "lb", growth: 0.045, days: [1, 4], lifts: [["Back Squat", 95], ["Bench Press", 65], ["Romanian Deadlift", 95], ["Push-up", null]] },
  { name: "Marcus Reed", unit: "lb", growth: 0.025, days: [1, 3, 5], lifts: [["Deadlift", 225], ["Overhead Press", 95], ["Barbell Row", 135], ["Pull-up", null]] },
  { name: "Sofia Alvarez", unit: "kg", growth: 0.03, days: [2, 6], lifts: [["Goblet Squat", 16], ["Hip Thrust", 50], ["Lat Pulldown", 35], ["Lunge", null]] },
];
const rows = [];
for (let t = Date.UTC(2026, 5, 1); t < Date.UTC(2026, 11, 1); t += 864e5) {
  const d = new Date(t);
  for (const p of people) {
    if (!p.days.includes(d.getUTCDay()) || rand() < 0.12) continue; // missed session
    for (const [lift, start] of p.lifts) {
      const step = p.unit === "kg" ? 2.5 : 5;
      const weight = start === null ? "" : Math.round((start * (1 + p.growth * (d.getUTCMonth() - 5))) / step) * step;
      rows.push([d.toISOString().slice(0, 10), p.name, lift, 3 + (rand() < 0.3), 8 + Math.floor(rand() * 5), weight, p.unit]);
    }
  }
}
// Mistakes a real spreadsheet would have.
rows.splice(20, 0, ["2026-06-31", "Maya Chen", "Back Squat", 3, 10, 95, "lb"]);
rows.splice(75, 0, ["2026-07-10", "Marcus Reed", "Deadlift", 3, "8-10", 225, "lb"]);
writeFileSync("data/sample-workouts.csv", ["date,client,exercise,sets,reps,weight,unit", ...rows.map((r) => r.join(","))].join("\n") + "\n");
