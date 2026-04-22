# Diplomat — Debate Trainer

A real-life debate trainer powered by GPT-4o. Practice handling hecklers, accusations, tough interviews, press conferences, and more — with voice support and live coaching.

---

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Add your OpenAI API key

Create a `.env.local` file in the root:

```
OPENAI_API_KEY=your_openai_api_key_here
```

Get your key at: https://platform.openai.com/api-keys

### 3. Run the app

```bash
npm run dev
```

Open http://localhost:3000

---

## Features

### 6 Debate Arenas
| Arena | Persona | Good for |
|---|---|---|
| Diplomat | Ambassador Yusuf Al-Rashid | International negotiations, UN-style debates |
| CAT / GD | Dr. Priya Nair (IIM-A panelist) | MBA admissions, group discussions |
| Crisis | Arjun Mehta (angry stakeholder) | Real-life confrontations, conflict resolution |
| Boardroom | Director Meera Kapoor (CFO) | Corporate disagreements, budget battles |
| Press Conference | Journalist Rohan Verma | Media handling, PR crises |
| Job / VC | Vikram Sinha (VC partner) | Tough interviews, investor pitches |

### Survival Tactics Panel (⚡ button)
Hit the lightning bolt anytime during a debate to access:

| Tactic | When to use |
|---|---|
| **I don't know this topic** | You're caught off-guard — get bridge phrases |
| **Handle a heckler** | Someone is interrupting aggressively |
| **Accusation thrown at me** | A serious charge has been made |
| **Re-answer / I fumbled** | You want to course-correct gracefully |
| **Stay calm under fire** | Opponent is trying to rattle you emotionally |
| **Buy thinking time** | Need 10-15 seconds without going silent |

### Live Coaching
After every AI response, you get a one-line amber coaching note:
> "You gave a good counter but used vague language — cite a specific treaty or data point next time."

### Performance Scoring (📊 button)
After 4+ exchanges, get scored on:
- Clarity (1–10)
- Logic (1–10)
- Diplomacy (1–10)
- Composure (1–10)
- Persuasion (1–10)

### Voice Features
- **AI speaks** — opponent voices their lines (uses best available browser voice)
- **You speak** — tap 🎤 to speak your argument (Chrome only)
- Toggle AI voice with 🔊/🔇

### Difficulty Levels
- **Trainee** — gentle pushback, gives hints
- **Sharp** — firm and realistic, demands specifics
- **Ruthless** — aggressive, uses logical traps and emotional pressure

---

## Tech Stack

- Next.js 14
- React 18
- OpenAI GPT-4o via API
- Web Speech API (voice input + output — browser native, no cost)
- Zero external UI libraries

---

## File Structure

```
diplomat-app/
├── pages/
│   ├── index.js          ← Main app (all UI + logic)
│   └── api/
│       └── debate.js     ← OpenAI API route (key stays server-side)
├── styles/
│   ├── globals.css       ← Base styles + fonts
│   └── anim.css          ← Animations
├── .env.local            ← Your API key (create this)
└── package.json
```

---

## Customise

### Add new scenarios
In `pages/index.js`, find the `SCENARIOS` object and add to any mode array.

### Add new modes
Add to the `MODES` array with a persona name and role, then add scenarios in `SCENARIOS`.

### Change the AI model
In `pages/api/debate.js`, change `"gpt-4o"` to `"gpt-4o-mini"` for faster/cheaper responses.

---

## Cost estimate
- GPT-4o: ~$0.005 per full debate session (10 exchanges)
- GPT-4o-mini: ~$0.0003 per session (if you want cheaper)
