<div align="center">

# ⚔️ RPG Skill Tree
### Turn your goals into a character you level up

Habit and goal tracking, reimagined as an interactive RPG skill tree. Every habit is a quest node, every milestone unlocks the next, and every completion levels up a real stat on your character.

</div>

---

## 📸 Screenshots

<div align="center">

### Quest Gallery
![Quest Gallery](./screenshots/quests-gallery.png)

### Skill Tree View
![Skill Tree](./screenshots/skill-tree.png)

### Character Stats
![Character Stats](./screenshots/character-stats.png)

### Login
![Login](./screenshots/login.png)

</div>

---

## ✨ What is this?

Personal development goals are usually a flat to-do list. This turns them into a **dependency graph**: quests are locked until their prerequisites are done, completing one unlocks the next, and every quest feeds XP into one of six RPG stats — **STR, AGI, INT, WIS, CHA, END**. Finish enough quests and your character actually levels up.

It's built to be trivially extensible: every quest tree — running, calisthenics, learning guitar, public speaking, whatever — is defined as a plain data object in one file. Add a new one there and it's instantly live in the app, seedable for any user with no database work.

## 🧩 Core Features

- **Interactive dependency graph** — an [@xyflow/react](https://reactflow.dev/) canvas where quests visually unlock as you progress
- **RPG stat system** — six stats (Strength, Agility, Intellect, Wisdom, Charisma, Endurance), each fed by different quests
- **Character leveling** — total XP rolls up into a level with a proper RPG-style curve
- **11 built-in quest campaigns** spanning fitness, calisthenics, acrobatics, learning, mindfulness, music, and career — see the full list below
- **One-file quest expansion system** — add a new campaign by editing a single TypeScript file, no SQL required
- **Database-enforced game rules** — XP awarding, dependency unlocking, and anti-cheat guards (you can't re-complete or skip-complete a quest) all live in Postgres triggers, not just the frontend
- **Full auth flow** — sign up, email confirmation handling, sign in, sign out, protected routes

## 🗺️ Included Quest Campaigns

| Campaign | Focus Stats | Nodes |
|---|---|---|
| The Iron Runner Campaign | AGI, END | 5 |
| Scholar's Ascent | INT, WIS | 5 |
| Iron Body Protocol | STR, END | 4 |
| The Silver Tongue Path | CHA | 4 |
| The Mindful Mind | WIS | 4 |
| The Builder's Guild | INT, CHA | 4 |
| Acrobatics: Handstand & Backflip | AGI | 5 |
| Calisthenics Ascension (pull-ups → muscle-up) | STR | 5 |
| The Guitarist's Path | INT, AGI, WIS, CHA | 5 |
| The Pianist's Path | AGI, INT, WIS, CHA | 5 |
| The Drummer's Path | AGI, END, CHA | 5 |

## 🛠️ Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js (App Router) + React |
| Styling | Tailwind CSS |
| Graph UI | @xyflow/react (React Flow) |
| Backend | Supabase — Postgres, Auth, Row Level Security |
| Icons | lucide-react |
| Hosting | Vercel |

## 🏗️ How It Works

```
lib/quest-templates.ts     ⭐ Add a new quest campaign here — that's it
lib/seed-quest-template.ts    Turns a template into real rows for a user
sql/                           Schema + game-logic triggers (XP, unlocking, anti-cheat)
components/skill-tree/         The React Flow canvas + custom quest node UI
app/                            Pages: login, quest gallery, tree view, character stats
```

**The dependency logic lives in the database, not the client.** When a quest is marked `Completed`:
1. A trigger adds its XP to the right stat column on `user_stats`.
2. It checks every quest that depends on it — if *all* of that quest's prerequisites are now done, it flips it from `Locked` to `Available`.
3. A separate guard trigger rejects the write outright if the quest wasn't `Available` in the first place — so a quest can never be completed twice or skipped ahead of its prerequisites, no matter what the UI does.

## 🚀 Getting Started

1. Create a [Supabase](https://supabase.com) project.
2. Run the SQL files in `sql/` **in order** (`001`, `002`, `003`) in the Supabase SQL editor.
3. Install dependencies:
   ```bash
   npm install
   ```
4. Add your environment variables to `.env.local` (see `.env.example`):
   ```
   NEXT_PUBLIC_SUPABASE_URL=your-project-url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```
5. Run it:
   ```bash
   npm run dev
   ```
6. Sign up, confirm your email if prompted, and pick a campaign from the Quest Gallery.

## ☁️ Deploying

Deploys to [Vercel](https://vercel.com) with zero extra config — it auto-detects Next.js. Just:
1. Push this repo to GitHub/GitLab/Bitbucket.
2. Import it into Vercel.
3. Add the two environment variables above under Project Settings → Environment Variables.
4. Deploy, then add the resulting URL to Supabase under Authentication → URL Configuration.

## ➕ Adding Your Own Quest Campaign

Open `lib/quest-templates.ts` and add an object like this:

```ts
const myNewCampaign: QuestTemplate = {
  id: 'my-new-campaign',
  title: 'My New Campaign',
  description: 'A short description.',
  theme: 'fitness',
  nodes: [
    { localId: 'a', title: 'Step 1', description: '...', xpReward: 100, statCategory: 'STR', targetMetric: '...' },
    { localId: 'b', title: 'Step 2', description: '...', xpReward: 200, statCategory: 'END', targetMetric: '...' },
  ],
  edges: [{ from: 'a', to: 'b' }],
};

export const QUEST_TEMPLATES: QuestTemplate[] = [
  // ...existing campaigns,
  myNewCampaign,
];
```

It shows up in the Quest Gallery immediately — no database migration needed.

---

<div align="center">

*Built with Next.js, Supabase, and a slightly excessive love of RPG stat screens.*

</div>