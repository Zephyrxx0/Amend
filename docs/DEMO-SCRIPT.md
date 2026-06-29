# Amend — Demo Script

**Duration:** 75-90 seconds
**Setup:** Pre-seeded database (run `npx prisma db seed`), Chrome signed in as Priya Sharma
**Roles:** Priya Sharma (citizen) → Suresh Kumar (repairer) → Aditya Joshi (admin)

## Pre-Demo Checklist

- [ ] `npx prisma db seed` completed — all tables populated
- [ ] Browser open to deployed URL (or localhost:3000)
- [ ] Signed in as Priya Sharma (citizen1@mend-demo.dev)
- [ ] DevTools closed, browser in full-screen
- [ ] Phone hotspot ready (backup if WiFi drops)
- [ ] Run through once before presenting

## Demo Sequence

| Time | Who | Action | What to Say | Fallback |
|------|-----|--------|-------------|----------|
| **0:00** | Priya | Open app → map loads with heatmap | "This is Amend — a living map of civic issues in Mumbai. Every dot is a real reported problem. The amber glow shows problem density — hotter means more issues." | Preload tab; if map fails, refresh |
| **0:10** | Priya | Click **Report** button → take/choose photo | "Watch how fast this works. I snap a photo of a pothole..." | Skip photo if camera fails; use file upload |
| **0:15** | Priya | AI categorizes photo → review screen appears | "...and in under 3 seconds, AI identifies it as a pothole, medium severity." | If AI fails: show pre-seeded "AI would return: Pothole / Medium" fallback message |
| **0:25** | Priya | Confirm issue → submit → pin appears on map → heatmap shifts | "The pin appears instantly and the heatmap responds — this area just got hotter." | Pre-seed a visible REPORTED issue nearby as visual backup |
| **0:35** | Priya | Click a nearby REPORTED pin → **Upvote** | "Now I'll verify a neighbor's report. I need to be within 500 meters — the app checks my location." | If GPS fails: show proximity check UI with manual pin option |
| **0:45** | Priya | Map tour — scroll, click different colored pins | "Orange is Reported, blue is Verified by 3 neighbors, green is Resolved. Filter by category — potholes, water leakage, garbage..." | Pre-load map at zoom level showing all pin colors |
| **0:55** | Priya | Sign out | *(no narration — brief pause for transition)* | — |
| **1:00** | Suresh | Sign in as Suresh Kumar (repairer1@mend-demo.dev) → click **Dashboard** | "Now let's see the repairer view. Suresh is a municipal repairer — he sees a queue sorted by urgency." | Pre-sign-in in another tab as fallback |
| **1:05** | Suresh | Scroll repair queue — overdue badges, categories, severity | "Overdue issues are red and at the top. He can claim an issue and mark it in progress. Two issues are already claimed — showing the full workflow." | Scroll slowly so data is visible even on slow connections |
| **1:20** | Suresh | *(Optional: show Unclaim flow if time allows)* | *(per D-18 — skip if behind schedule)* | Skip |
| **1:25** | Suresh | Sign out | *(brief pause)* | — |
| **1:30** | Aditya | Sign in as Aditya Joshi (admin@mend-demo.dev) → click **Dashboard** | "Aditya is the city admin. He sees aggregate stats, zone-by-zone health scores, and AI insights." | Pre-sign-in in another tab |
| **1:35** | Aditya | Show stats grid → Civic Health Score (color-coded per zone) | "Each zone gets a Civic Health Score from 0 to 100. Green is good, red needs attention. Bandra is at 72 — adequate, trending up." | Scroll through zones |
| **1:45** | Aditya | Click **Generate Insights** in AI panel | "AI analyzes patterns across all issues — top risk zones, recurring problems, response time trends. Generated in seconds." | If AI generation fails: "The insights are pre-computed from the seed data" — show seeded data |
| **1:55** | Aditya | Back to map → click any pin → **Generate Complaint Letter** | "From any issue, a citizen can generate a formal complaint letter with one click. AI drafts it with all the issue details." | If AI fails: show pre-written letter template |
| **2:05** | Aditya | Back to map as final shot | "Amend turns every citizen into a civic sensor. Report, verify, resolve — and the map tells the story." | — |

**Total: ~80-90 seconds** (adjust Unclaim step to stay within 90s)

## Timing Breakdown

| Section | Duration | Cumulative |
|---------|----------|------------|
| Map opening + heatmap | 10s | 0:10 |
| Live report (photo + AI) | 15-20s | 0:30 |
| Live upvote | 10s | 0:40 |
| Map tour (pins, filters) | 15s | 0:55 |
| Role switch → Repairer | 5s | 1:00 |
| Repairer dashboard | 15-20s | 1:20 |
| *(Optional: Unclaim)* | *(0-10s)* | *(1:30)* |
| Role switch → Admin | 5s | 1:25 |
| Admin dashboard | 15-20s | 1:45 |
| Complaint letter | 10s | 1:55 |
| Map closing | 5s | 2:00 |

## Fallback Strategy

| Risk | Impact | Mitigation |
|------|--------|------------|
| Gemini API rate limited or times out | Can't show live AI categorization | Show pre-seeded fallback result: "The AI would categorize this as Pothole / Medium severity. For the demo, here's how it looks." Seed stores fallback per category (D-14). |
| GPS location inaccurate or denied | Can't show proximity check | Show the proximity UI: "The app detects you're too far — it offers manual pin placement. Here's how that looks." Click manual pin option. |
| Map doesn't load (Google Maps API key issue) | Entire demo fails | Preload the map in a background tab. If it fails: "The map would normally render here with the heatmap." Show static screenshot. |
| Sign-in fails (auth service down) | Can't switch roles | Use pre-signed-in incognito windows. Keep secondary window ready. |
| Network drops entirely | App stops working | Phone hotspot as backup. Pre-cache key screenshots. |

## "Wow" Moments to Pause On

1. **AI categorization speed (<3s)** — "That was under 3 seconds. The same AI that powers Google's image search."
2. **Heatmap density shift** — "See how the map responds. Every report makes the problem visible."
3. **Civic Health Score color coding** — "Green, yellow, orange, red — at a glance, you know which neighborhoods need help."
4. **Complaint letter generation** — "A formal letter, drafted by AI, ready to send to the municipal corporation."
5. **Badges on leaderboard** — "Road Watcher. Community Hero. City Fixer. Gamification that drives real civic action."
