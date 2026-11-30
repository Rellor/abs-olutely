# Abs-olutely

Are you ready to work out? Abs-olutely. A workout planner: dance, dance warm-ups, workout warm-ups, dumbbells, resistance bands, no-tools, cardio and stretching.
Pick time, body parts, tools, intensity or max weight, and exercises to skip. Save workouts you like (stored in your browser).

## Run locally
```
npm install
npm run dev
```
Open http://localhost:3000

## Deploy on Vercel
1. Push this folder to a GitHub repo.
2. In Vercel: Add New → Project → import the repo. Framework is detected as Next.js; no settings needed.
3. Deploy.

## Where things live
- `lib/exercises.ts` – the exercise library (add your own with the `e(...)` helper)
- `lib/generator.ts` – how workouts are planned (times, sets, reps, weights)
- `components/` – UI
