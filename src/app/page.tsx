"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight, Droplet, Minus, Plus, X } from "lucide-react";
import { CheckRow, Hint, PageHead, Sheet } from "@/components/ui";
import { Bloom, PetalMark } from "@/components/Petal";
import {
  dayProgress,
  formatMoney,
  petalsFor,
  toggleItem,
  usePlanner,
  type PetalGroup,
} from "@/lib/store";
import {
  addDays,
  formatLong,
  fromKey,
  greetingFor,
  monthKey,
  relativeDay,
  runsOn,
  WEEKDAY_SHORT,
} from "@/lib/date";
import { MOODS, uid } from "@/lib/defaults";
import { stripFormatting } from "@/components/NoteText";
import type { Habit, Mood, Supplement } from "@/lib/types";

export default function TodayPage() {
  const { state, today, update } = usePlanner();
  const groups = petalsFor(state, today);
  const { done, total } = dayProgress(state, today);
  const name = state.settings.name;
  const allDone = total > 0 && done === total;
  const next = groups.flatMap((g) => g.items).find((i) => !i.done);

  return (
    <div className="column">
      <PageHead
        title={`${greetingFor()}${name ? `, ${name}` : ""}.`}
        sub={
          <>
            {formatLong(today)}
            {next && !allDone ? (
              <>
                {" "}
                · next: <strong>{next.title}</strong>
              </>
            ) : null}
          </>
        }
      />

      <BloomPanel groups={groups} done={done} total={total} />

      <div className="grid" style={{ marginTop: "var(--gap)" }}>
        <section className="panel span-7 rise rise-3" aria-labelledby="list-title">
          <div className="panel-head">
            <h2 id="list-title" className="panel-title">
              Today&apos;s list <span className="count tnum">{total - done} left</span>
            </h2>
            <Link href="/routine" className="link">
              Edit routine
            </Link>
          </div>
          {groups.map((g) =>
            g.total === 0 ? null : (
              <ListGroup
                key={g.id}
                group={g}
                onToggle={(item) => update((s) => toggleItem(s, item, today))}
              />
            ),
          )}
          {total === 0 ? (
            <div className="empty">
              <strong>Nothing planned for today</strong>
              Add steps on the <Link href="/routine" className="link">Routine</Link> page, or tap + to add a task.
            </div>
          ) : null}
        </section>

        <div className="span-5 stack rise rise-4">
          <CheckIn />
          <WaterAndSupplements />
          <Habits />
          <Reminders />
          <ComingUp />
          <Week />
          <MealsToday />
          <MoneyCard />
          <PinnedNote />
        </div>
      </div>

      <Hint>Tap a circle to tick it off. Each group fills one petal. Use + to add anything, from any page.</Hint>
    </div>
  );
}

/* ---------- The bloom ---------- */

function BloomPanel({ groups, done, total }: { groups: PetalGroup[]; done: number; total: number }) {
  const planned = groups.filter((g) => g.total > 0);
  const full = planned.filter((g) => g.done === g.total).length;
  const allDone = total > 0 && done === total;
  const message = allDone
    ? "Your day is in full bloom."
    : done === 0
      ? "A fresh day. Start with one small thing."
      : full > 0
        ? `${full} of ${planned.length} petals full. Keep going gently.`
        : `${done} of ${total} done. It's coming together.`;

  return (
    <section className="bloom-panel rise rise-2" aria-labelledby="bloom-title">
      <h2 id="bloom-title" className="sr-only">
        Today&apos;s bloom
      </h2>
      <p className="bloom-message">{message}</p>
      <div className="bloom-flower">
        <Bloom
          petals={groups.map((g) => ({
            key: g.id,
            fraction: g.total ? g.done / g.total : -1,
            color: `var(--${g.id})`,
          }))}
          title={`${done} of ${total} done today`}
        />
      </div>
      <ul className="bloom-legend">
        {groups.map((g) => {
          const complete = g.total > 0 && g.done === g.total;
          return (
            <li key={g.id}>
              <Link
                href={g.href}
                className="bloom-key"
                aria-label={`${g.label}: ${g.total ? `${g.done} of ${g.total} done` : "nothing planned"}`}
              >
                <PetalMark fraction={g.total ? g.done / g.total : 0} color={`var(--${g.id})`} size={26} />
                <span className="bloom-key-text">
                  <span className="bloom-key-name">{g.label}</span>
                  <span className="bloom-key-count">
                    {g.total === 0 ? "Free" : complete ? "All done" : `${g.done} of ${g.total}`}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="bloom-foot">
        <div
          className="progress-line"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={done}
          aria-label="Today's progress"
        >
          <div style={{ transform: `scaleX(${total ? done / total : 0})` }} />
        </div>
        <span className="small muted tnum">
          {done} of {total} done
        </span>
      </div>
    </section>
  );
}

function ListGroup({
  group: g,
  onToggle,
}: {
  group: PetalGroup;
  onToggle: (item: PetalGroup["items"][number]) => void;
}) {
  const complete = g.done === g.total;
  const [open, setOpen] = useState(!complete);
  const [wasComplete, setWasComplete] = useState(complete);
  // Fold a group the moment it is finished; unfold if something is unticked.
  if (complete !== wasComplete) {
    setWasComplete(complete);
    setOpen(!complete);
  }
  const listId = `group-${g.id}`;
  return (
    <div>
      <h3 className="group-label">
        <button
          type="button"
          className="group-toggle"
          aria-expanded={open}
          aria-controls={listId}
          onClick={() => setOpen((o) => !o)}
        >
          <ChevronRight size={16} aria-hidden="true" />
          <PetalMark fraction={g.done / g.total} color={`var(--${g.id})`} size={18} />
          {g.label}
        </button>
        {complete ? (
          <span className="done-pill">All done</span>
        ) : (
          <span className="tnum small">
            {g.done}/{g.total}
          </span>
        )}
      </h3>
      {open ? (
        <ul className="rows" id={listId}>
          {g.items.map((item) => (
            <CheckRow
              key={item.id}
              done={item.done}
              onToggle={() => onToggle(item)}
              title={item.title}
              sub={item.sub}
              tint={`var(--${g.id})`}
            />
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/* ---------- Check-in ---------- */

function CheckIn() {
  const { state, today, update } = usePlanner();
  const log = state.daily[today] ?? {};
  const setLog = (p: Partial<typeof log>) =>
    update((s) => ({ ...s, daily: { ...s.daily, [today]: { ...(s.daily[today] ?? {}), ...p } } }));
  const intention = state.intentions[today] ?? "";

  return (
    <section className="panel" aria-labelledby="checkin-title">
      <div className="panel-head">
        <h2 id="checkin-title" className="panel-title">
          Check in
        </h2>
      </div>
      <p className="sub-head" id="mood-label">
        How do you feel?
      </p>
      <div className="scale" role="group" aria-labelledby="mood-label">
        {MOODS.map((m) => (
          <button
            key={m.value}
            type="button"
            aria-pressed={log.mood === m.value}
            onClick={() => setLog({ mood: log.mood === m.value ? undefined : (m.value as Mood) })}
          >
            {m.label}
          </button>
        ))}
      </div>
      <p className="sub-head" id="energy-label">
        Energy
      </p>
      <div className="scale" role="group" aria-labelledby="energy-label">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={log.energy === n}
            aria-label={`Energy ${n} of 5`}
            onClick={() => setLog({ energy: log.energy === n ? undefined : n })}
          >
            {n}
          </button>
        ))}
      </div>
      <label className="field" style={{ marginTop: 16 }}>
        <span className="sub-head" style={{ margin: "0 2px" }}>
          Today I want to feel
        </span>
        <input
          className="input"
          value={intention}
          placeholder="Calm, rested, on top of things…"
          maxLength={80}
          onChange={(e) =>
            update((s) => ({ ...s, intentions: { ...s.intentions, [today]: e.target.value } }))
          }
        />
      </label>
    </section>
  );
}

/* ---------- Water & supplements ---------- */

function WaterAndSupplements() {
  const { state, today, update } = usePlanner();
  const [editing, setEditing] = useState(false);
  const goal = state.settings.waterGoal;
  const water = state.daily[today]?.water ?? 0;
  const ticked = new Set(state.done[today] ?? []);
  const setWater = (n: number) =>
    update((s) => ({
      ...s,
      daily: { ...s.daily, [today]: { ...(s.daily[today] ?? {}), water: Math.max(0, Math.min(20, n)) } },
    }));

  return (
    <section className="panel" aria-labelledby="water-title">
      <div className="panel-head">
        <h2 id="water-title" className="panel-title">
          Water <span className="count tnum">{water} of {goal} glasses</span>
        </h2>
        <span style={{ display: "flex", gap: 2 }}>
          <button type="button" className="icon-btn" aria-label="One glass less" onClick={() => setWater(water - 1)}>
            <Minus size={18} />
          </button>
          <button type="button" className="icon-btn" aria-label="One glass more" onClick={() => setWater(water + 1)}>
            <Plus size={18} />
          </button>
        </span>
      </div>
      <div className="drops" role="group" aria-label="Glasses of water">
        {Array.from({ length: Math.max(goal, water) }, (_, i) => (
          <button
            key={i}
            type="button"
            className={`drop${i < water ? " is-full" : ""}`}
            aria-label={`${i + 1} glass${i ? "es" : ""}`}
            aria-pressed={i < water}
            onClick={() => setWater(i + 1 === water ? i : i + 1)}
          >
            <Droplet size={26} strokeWidth={1.75} fill={i < water ? "currentColor" : "none"} />
          </button>
        ))}
      </div>

      <div className="sub-head" style={{ marginTop: 18 }}>
        <span>Supplements</span>
        <button type="button" className="link" style={{ border: 0, background: "none" }} onClick={() => setEditing(true)}>
          Edit
        </button>
      </div>
      {state.supplements.length ? (
        <ul className="rows">
          {state.supplements.map((sp) => (
            <CheckRow
              key={sp.id}
              done={ticked.has(sp.id)}
              title={sp.title}
              sub={sp.note}
              tint="var(--work)"
              onToggle={() => update((s) => toggleItem(s, { id: sp.id, kind: "routine" }, today))}
            />
          ))}
        </ul>
      ) : (
        <p className="small muted">No supplements. Tap Edit to add vitamins or medicine.</p>
      )}
      <ListEditor<Supplement>
        open={editing}
        onClose={() => setEditing(false)}
        title="Supplements"
        items={state.supplements}
        placeholder="e.g. Vitamin B12"
        make={(title) => ({ id: uid(), title })}
        onChange={(supplements) => update((s) => ({ ...s, supplements }))}
      />
    </section>
  );
}

/* ---------- Habits ---------- */

function Habits() {
  const { state, today, update } = usePlanner();
  const [editing, setEditing] = useState(false);
  const habits = state.habits.filter((h) => runsOn(h.days, today));
  const ticked = new Set(state.done[today] ?? []);
  const doneCount = habits.filter((h) => ticked.has(h.id)).length;
  const last7 = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));

  return (
    <section className="panel" aria-labelledby="habit-title">
      <div className="panel-head">
        <h2 id="habit-title" className="panel-title">
          Habits <span className="count tnum">{doneCount} of {habits.length}</span>
        </h2>
        <button type="button" className="link" style={{ border: 0, background: "none" }} onClick={() => setEditing(true)}>
          Edit
        </button>
      </div>
      {habits.length ? (
        <ul className="rows">
          {habits.map((h) => (
            <CheckRow
              key={h.id}
              done={ticked.has(h.id)}
              title={h.title}
              tint="var(--accent)"
              onToggle={() => update((s) => toggleItem(s, { id: h.id, kind: "routine" }, today))}
              aside={
                <span className="dots" aria-label="Last 7 days" style={{ paddingRight: 8 }}>
                  {last7.map((d) => (
                    <span
                      key={d}
                      className={`dot${(state.done[d] ?? []).includes(h.id) ? " on" : runsOn(h.days, d) ? "" : " off-day"}`}
                    />
                  ))}
                </span>
              }
            />
          ))}
        </ul>
      ) : (
        <p className="small muted">No habits yet. Tap Edit to add one, like “10 minutes outside”.</p>
      )}
      {habits.length ? <p className="small muted" style={{ marginTop: 10 }}>Dots show the last 7 days.</p> : null}
      <ListEditor<Habit>
        open={editing}
        onClose={() => setEditing(false)}
        title="Habits"
        items={state.habits}
        placeholder="e.g. Read 10 pages"
        make={(title) => ({ id: uid(), title, days: [] })}
        onChange={(habits) => update((s) => ({ ...s, habits }))}
      />
    </section>
  );
}

/* ---------- Reminders ---------- */

function Reminders() {
  const { state, update, showToast } = usePlanner();
  const [text, setText] = useState("");
  const add = () => {
    const t = text.trim();
    if (!t) return;
    update((s) => ({ ...s, reminders: [...s.reminders, { id: uid(), title: t, createdAt: Date.now() }] }));
    setText("");
  };
  return (
    <section className="panel" aria-labelledby="rem-title">
      <div className="panel-head">
        <h2 id="rem-title" className="panel-title">
          Reminders <span className="count tnum">{state.reminders.length}</span>
        </h2>
      </div>
      {state.reminders.length ? (
        <ul className="rows">
          {state.reminders.map((r) => (
            <CheckRow
              key={r.id}
              done={false}
              title={r.title}
              tint="var(--accent)"
              onToggle={() => {
                const before = state.reminders;
                update((s) => ({ ...s, reminders: s.reminders.filter((x) => x.id !== r.id) }));
                showToast("Reminder done", () => update((s) => ({ ...s, reminders: before })));
              }}
            />
          ))}
        </ul>
      ) : (
        <p className="small muted">Something to remember? It stays here every day until you tick it.</p>
      )}
      <form
        className="inline-add"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <label className="sr-only" htmlFor="new-reminder">
          New reminder
        </label>
        <input
          id="new-reminder"
          className="input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Call the dentist"
          enterKeyHint="done"
        />
        <button type="submit" className="btn btn-primary" aria-label="Add reminder" style={{ paddingInline: 14 }}>
          <Plus size={18} />
        </button>
      </form>
    </section>
  );
}

/* ---------- Coming up ---------- */

function ComingUp() {
  const { state, today } = usePlanner();
  const end = addDays(today, 7);
  const items = [
    ...state.events
      .filter((e) => e.date >= today && e.date <= end)
      .map((e) => ({ id: e.id, date: e.date, time: e.time, title: e.title, kind: "Event" })),
    ...state.tasks
      .filter((t) => !t.done && t.date > today && t.date <= end)
      .map((t) => ({ id: t.id, date: t.date, time: t.time, title: t.title, kind: "Task" })),
  ]
    .sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? "99").localeCompare(b.time ?? "99"))
    .slice(0, 5);

  return (
    <section className="panel" aria-labelledby="up-title">
      <div className="panel-head">
        <h2 id="up-title" className="panel-title">
          Coming up
        </h2>
        <Link href="/calendar" className="link">
          Calendar
        </Link>
      </div>
      {items.length ? (
        <ul className="rows">
          {items.map((i) => (
            <li key={i.id} className="row" style={{ minHeight: 52 }}>
              <span className="row-main">
                <span className="row-title">{i.title}</span>
                <span className="row-sub">
                  {relativeDay(i.date, today)}
                  {i.time ? ` · ${i.time}` : ""} · {i.kind}
                </span>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="small muted">Nothing in the next 7 days. Add plans in the Calendar.</p>
      )}
    </section>
  );
}

/* ---------- Week of flowers ---------- */

function Week() {
  const { state, today } = usePlanner();
  const dow = (fromKey(today).getDay() + 6) % 7;
  const start = addDays(today, -dow);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));

  return (
    <section className="panel" aria-labelledby="week-title">
      <div className="panel-head">
        <h2 id="week-title" className="panel-title">
          This week
        </h2>
      </div>
      <div className="week">
        {days.map((d) => {
          const future = d > today;
          const groups = petalsFor(state, d);
          const p = dayProgress(state, d);
          return (
            <div
              key={d}
              className={`week-day${d === today ? " is-today" : ""}`}
              title={future ? "Still to come" : `${p.done} of ${p.total} done`}
            >
              <Bloom
                showCentre={false}
                petals={groups.map((g) => ({
                  key: g.id,
                  fraction: future ? 0 : g.total ? g.done / g.total : -1,
                  color: `var(--${g.id})`,
                }))}
                title={`${WEEKDAY_SHORT[fromKey(d).getDay()]}: ${future ? "still to come" : `${p.done} of ${p.total} done`}`}
              />
              <span>{WEEKDAY_SHORT[fromKey(d).getDay()]}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ---------- Meals & money ---------- */

function MealsToday() {
  const { state, today } = usePlanner();
  const m = state.meals[today] ?? {};
  const slots = [
    ["breakfast", "Breakfast"],
    ["lunch", "Lunch"],
    ["dinner", "Dinner"],
  ] as const;
  return (
    <section className="panel" aria-labelledby="meals-title">
      <div className="panel-head">
        <h2 id="meals-title" className="panel-title">
          Meals today
        </h2>
        <Link href="/groceries#meals" className="link">
          Plan meals
        </Link>
      </div>
      <ul className="rows">
        {slots.map(([k, label]) => (
          <li key={k} className="row" style={{ minHeight: 48 }}>
            <span className="row-main">
              <span className="row-sub">{label}</span>
              <span className="row-title">{m[k] || <span className="muted">Not planned</span>}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function MoneyCard() {
  const { state, today } = usePlanner();
  const month = monthKey(today);
  const { currency, monthlyBudget } = state.settings;
  const spent = state.txns
    .filter((t) => t.kind === "expense" && t.date.startsWith(month))
    .reduce((a, t) => a + t.amount, 0);
  const left = monthlyBudget - spent;
  const ratio = monthlyBudget ? Math.min(1, spent / monthlyBudget) : 0;
  const paid = new Set(state.txns.filter((t) => t.billId && t.date.startsWith(month)).map((t) => t.billId));
  const day = Number(today.slice(8));
  const dueSoon = state.bills.filter((b) => !paid.has(b.id) && b.dueDay >= day && b.dueDay <= day + 5);

  return (
    <section className="panel" aria-labelledby="money-title">
      <div className="panel-head">
        <h2 id="money-title" className="panel-title">
          Money this month
        </h2>
        <Link href="/money" className="link">
          Open
        </Link>
      </div>
      <p className="figure">{formatMoney(Math.max(left, 0), currency)}</p>
      <p className="small muted tnum" style={{ marginTop: 4 }}>
        {left >= 0 ? "left to spend" : <span style={{ color: "var(--negative)" }}>{formatMoney(-left, currency)} over budget</span>}{" "}
        · {formatMoney(spent, currency)} spent
      </p>
      <div className={`budget-bar${left < 0 ? " over" : ""}`} aria-hidden="true">
        <div style={{ transform: `scaleX(${ratio})` }} />
      </div>
      {dueSoon.length ? (
        <p className="small" style={{ marginTop: 12 }}>
          Due soon: {dueSoon.map((b) => `${b.name} on the ${b.dueDay}${ordinal(b.dueDay)}`).join(", ")}
        </p>
      ) : null}
    </section>
  );
}

function PinnedNote() {
  const { state } = usePlanner();
  const note = state.notes.filter((n) => n.pinned).sort((a, b) => b.updatedAt - a.updatedAt)[0];
  if (!note) return null;
  const text = stripFormatting(note.body).trim();
  return (
    <section className="panel" aria-labelledby="note-title">
      <div className="panel-head">
        <h2 id="note-title" className="panel-title">
          Pinned note
        </h2>
        <Link href={`/notes?id=${note.id}`} className="link">
          Open
        </Link>
      </div>
      <div className="row" style={{ flexDirection: "column", alignItems: "flex-start", padding: 16, gap: 4 }}>
        <span style={{ fontWeight: 500 }}>{note.title || "Untitled"}</span>
        <span className="row-sub" style={{ whiteSpace: "pre-line" }}>
          {text.length > 200 ? text.slice(0, 200).trimEnd() + "…" : text}
        </span>
      </div>
    </section>
  );
}

function ordinal(n: number) {
  if (n % 100 >= 11 && n % 100 <= 13) return "th";
  return ["th", "st", "nd", "rd"][n % 10] ?? "th";
}

/* ---------- Simple list editor (habits, supplements) ---------- */

function ListEditor<T extends { id: string; title: string }>({
  open,
  onClose,
  title,
  items,
  placeholder,
  make,
  onChange,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  items: T[];
  placeholder: string;
  make: (title: string) => T;
  onChange: (items: T[]) => void;
}) {
  const [text, setText] = useState("");
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <button type="button" className="btn btn-primary" onClick={onClose}>
          Done
        </button>
      }
    >
      <ul className="rows">
        {items.map((it) => (
          <li key={it.id} className="row" style={{ paddingLeft: 6 }}>
            <label className="sr-only" htmlFor={`edit-${it.id}`}>
              Name
            </label>
            <input
              id={`edit-${it.id}`}
              className="input"
              style={{ border: 0, background: "transparent" }}
              value={it.title}
              onChange={(e) => onChange(items.map((x) => (x.id === it.id ? { ...x, title: e.target.value } : x)))}
            />
            <button
              type="button"
              className="icon-btn danger"
              aria-label={`Remove ${it.title}`}
              onClick={() => onChange(items.filter((x) => x.id !== it.id))}
            >
              <X size={18} />
            </button>
          </li>
        ))}
      </ul>
      <form
        className="inline-add"
        onSubmit={(e) => {
          e.preventDefault();
          const t = text.trim();
          if (!t) return;
          onChange([...items, make(t)]);
          setText("");
        }}
      >
        <label className="sr-only" htmlFor={`add-${title}`}>
          Add
        </label>
        <input
          id={`add-${title}`}
          className="input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={placeholder}
        />
        <button type="submit" className="btn btn-primary" aria-label="Add" style={{ paddingInline: 14 }}>
          <Plus size={18} />
        </button>
      </form>
    </Sheet>
  );
}
