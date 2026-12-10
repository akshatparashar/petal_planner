# Petal Planner

A calm, all-in-one planner for your routine, skin & hair, work, calendar, fitness, groceries, money and notes.
Tick things off and watch your petals fill as your day comes into bloom.

Designed phone first, and works just as well on a computer.

## The bloom

Today shows one flower with six petals: **Morning, Afternoon, Evening, Care, Work and Move**. Every circle
you tick fills its petal from the centre out. When all six are full, the flower blooms. The week view shows
a small flower for each day.

## Sections

| Section | What it does |
| --- | --- |
| **Today** | The bloom, one list where everything can be ticked (folds groups you've finished), check-in (mood, energy, intention), water glasses, supplements, habits with 7-day dots, reminders that stay until ticked, coming up, this week, today's meals, money and a pinned note. |
| **Routine** | Morning / afternoon / evening steps with times and weekdays. Look at other days. **Edit** to change it. |
| **Skin & hair** | Week strip with a name for each day (Wash day, Oil night…), morning / night / weekly steps, and a **Products** shelf (Have, Running low, To buy) that sends what you need to Groceries. |
| **Fitness** | Weekly workout goal, time moved, active days, a workout log for the week, training-days calendar, copy last week. |
| **Work** | Add tasks with priority and time, today's agenda, move a task to the next day, carried-over tasks with "Move all to today", the next 7 days. |
| **Calendar** | Month grid with events, work tasks and workouts. Tap a day to see or add its plans. Month highlights. |
| **Groceries** | List by aisle, tick while shopping, Buy again, share the list. **Meals** tab: breakfast, lunch and dinner for each day, copy last week. |
| **Money** | Monthly budget, spending and income, daily allowance, where it went, and **monthly bills**: tick a bill when paid and it counts as spent. |
| **Notes** | Notes with headings, bold, lists and checklists. Read mode lets you tick checklist items. Pin a note to Today. |
| **Settings** | Name, light/dark, water and workout goals, currency, budget, back up & restore, start over. |

The **+** button (bottom right on a phone, top of the sidebar on a computer) adds a task, event,
spending, grocery item, workout, reminder or note from anywhere.

Every page ends with a one-line hint saying what to tap.

## Install on a phone

Open the site, then Safari → Share → **Add to Home Screen**, or Chrome → menu → **Install app**.
It opens full screen with its own icon.

## Accounts and data

- People create an account with a **user ID and password** (no email). Passwords are hashed with scrypt;
  after 8 wrong tries an account is locked for 15 minutes.
- A sign-in lasts a year and renews whenever the app is opened, so people stay signed in until they tap
  **Sign out** (Settings → Account).
- Data lives in **Turso** (libSQL), one row per planner section per user. The app also keeps a copy on the
  device, so it opens instantly and works offline; changes sync about a second after they're made, and again
  whenever the app is reopened or comes back online.
- On an iPhone, sign in once inside the home-screen app: it keeps its storage separate from Safari.

Tables (`users`, `sessions`, `planner_data`) are created automatically on first use.

## Environment variables

| Name | Value |
| --- | --- |
| `TURSO_DATABASE_URL` | `libsql://<your-db>.turso.io` |
| `TURSO_AUTH_TOKEN` | A Turso token with read and write access to that database |

Put them in `.env.local` for local work (never commit it). Without `TURSO_DATABASE_URL`, local development
falls back to a file database, `local.db`.

## Run locally

```bash
npm install
npm run dev      # http://localhost:3000
```

## Deploy to Vercel

1. In Vercel, **Add New → Project** and import this repository.
2. Before deploying, open **Environment Variables** and add `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`
   for Production (and Preview if you use preview links).
3. Click **Deploy**. Framework preset: Next.js; build command and output are detected automatically.

If you add or change the variables after the first deploy, redeploy so they take effect.

Built with Next.js 16 (App Router), React 19 and TypeScript. Fonts: Instrument Sans and Instrument Serif.
Icons: Lucide.
