# PartyScore Karaoke (FIRST RUN)

Mobile-first, fun-first karaoke scoring game.

**Core loop (per refinement doc):** sing → score → share challenge link → friends try to beat it.

- Arcade UI + big feedback
- One-screen play + score screen
- Clear mic onboarding
- Confetti on Personal Best (PB)
- Rounds + local leaderboard (localStorage)
- Share via **URL hash state** (`#c=...`) including challenge code (song id + score to beat + settings)

## Why this idea
People want a party game that starts instantly on phones and is frictionless to share. This is a "good enough" scoring toy using WebAudio pitch + energy so it feels responsive and fun (not harsh).

---

## Implementation plan (FIRST RUN, 10–25 steps)
1. Create new repo skeleton with `/frontend` (Angular) and `/backend` (optional placeholder).
2. Build mobile-first arcade visual style (gradients, big type, huge score).
3. Implement mic onboarding screen with clear permission copy.
4. Implement WebAudio `getUserMedia` capture with `AnalyserNode` time-domain reads.
5. Implement pitch estimation (autocorrelation/YIN-lite) + RMS energy per frame.
6. Implement fun-first scoring formula (energy + pitch stability + steadiness).
7. Implement Play screen: countdown → sing timer → live loudness + pitch feedback.
8. Implement rounds (3/5) with between-round state.
9. Implement Score screen with aggregate score.
10. Implement local leaderboard + PB tracking in `localStorage`.
11. Trigger confetti burst on PB.
12. Implement share challenge link generator encoding settings into **URL hash**.
13. Implement challenge parsing on landing (onboarding reads hash and sets target).
14. Add GitHub Pages workflow (build + deploy).
15. Configure Pages base href to `/<repo>/` and add SPA 404 fallback.
16. Document local run steps.

---

## v1 / v2 / v3 cycles (as implemented)
### v1 — MVP loop
- Mic onboarding → one round singing → get a score.
- Live feedback: loudness meter + pitch readout.

### v2 — Party loop
- Rounds (3 or 5) and aggregated run score.
- Local leaderboard persisted in `localStorage`.

### v3 — Share + arcade polish
- Share **challenge link** via URL hash state (`#c=...`).
- Challenge mode UI: "Beat X" target + win/try again.
- Confetti burst on personal best.
- Stronger arcade visuals + big score screen.

---

## How to run locally

### Frontend
```bash
cd frontend
npm ci
npm start
```
Then open: http://localhost:4200

### Backend
Not used (GitHub Pages hosting). `/backend` is a placeholder.

---

## Notes
- Scoring is intentionally *gentle* (fun-first). It uses pitch stability + steadiness + energy.
- Microphone access requires HTTPS in production (GitHub Pages provides HTTPS).
