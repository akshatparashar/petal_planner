"use client";

import { useState } from "react";
import { Segmented, Sheet } from "./ui";
import { formatMoney, usePlanner } from "@/lib/store";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, uid, WORKOUT_TYPES } from "@/lib/defaults";
import type { CalEvent, Priority, Task, TxnKind, Workout } from "@/lib/types";

/** Keeps a local draft in sync with the item a sheet was opened for. */
function useDraft<T>(item: T | null) {
  const [draft, setDraft] = useState<T | null>(item);
  const [prev, setPrev] = useState(item);
  if (item !== prev) {
    setPrev(item);
    setDraft(item);
  }
  return [draft, setDraft] as const;
}

function Foot({ onClose, form, disabled, onDelete }: { onClose: () => void; form: string; disabled: boolean; onDelete?: () => void }) {
  return (
    <>
      {onDelete ? (
        <button type="button" className="btn btn-danger" onClick={onDelete} style={{ marginRight: "auto" }}>
          Delete
        </button>
      ) : null}
      <button type="button" className="btn" onClick={onClose}>
        Cancel
      </button>
      <button type="submit" form={form} className="btn btn-primary" disabled={disabled}>
        Save
      </button>
    </>
  );
}

/* ---------- Task ---------- */

export const PRIORITIES: { value: Priority; label: string }[] = [
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
  { value: "none", label: "None" },
];

export function blankTask(date: string): Task {
  return { id: "", title: "", date, priority: "none", done: false };
}

export function TaskSheet({ task, onClose }: { task: Task | null; onClose: () => void }) {
  const { update, showToast, state } = usePlanner();
  const [d, setD] = useDraft(task);
  if (!d) return <Sheet open={false} onClose={onClose} title="">{null}</Sheet>;
  const isNew = !d.id;
  const save = () => {
    const title = d.title.trim();
    if (!title) return;
    const clean: Task = { ...d, title, time: d.time || undefined, note: d.note?.trim() || undefined, id: d.id || uid() };
    update((s) => ({
      ...s,
      tasks: isNew ? [...s.tasks, clean] : s.tasks.map((t) => (t.id === clean.id ? clean : t)),
    }));
    if (isNew) showToast("Task added");
    onClose();
  };
  const del = () => {
    const before = state.tasks;
    update((s) => ({ ...s, tasks: s.tasks.filter((t) => t.id !== d.id) }));
    showToast("Task deleted", () => update((s) => ({ ...s, tasks: before })));
    onClose();
  };
  return (
    <Sheet
      open={Boolean(task)}
      onClose={onClose}
      title={isNew ? "New task" : "Edit task"}
      footer={<Foot onClose={onClose} form="task-form" disabled={!d.title.trim()} onDelete={isNew ? undefined : del} />}
    >
      <form id="task-form" className="form-grid" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <label className="field">
          <span>Task</span>
          <input className="input" value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} placeholder="e.g. Send the invoice" autoFocus required />
        </label>
        <div className="form-row">
          <label className="field">
            <span>Day</span>
            <input className="input" type="date" value={d.date} onChange={(e) => setD({ ...d, date: e.target.value || d.date })} />
          </label>
          <label className="field">
            <span>Time (optional)</span>
            <input className="input" type="time" value={d.time ?? ""} onChange={(e) => setD({ ...d, time: e.target.value })} />
          </label>
        </div>
        <div className="field">
          <span className="label">Priority</span>
          <Segmented label="Priority" value={d.priority} onChange={(priority) => setD({ ...d, priority })} options={PRIORITIES} />
        </div>
        <label className="field">
          <span>Note (optional)</span>
          <input className="input" value={d.note ?? ""} onChange={(e) => setD({ ...d, note: e.target.value })} />
        </label>
      </form>
    </Sheet>
  );
}

/* ---------- Event ---------- */

export function blankEvent(date: string): CalEvent {
  return { id: "", title: "", date };
}

export function EventSheet({ event, onClose }: { event: CalEvent | null; onClose: () => void }) {
  const { update, showToast, state } = usePlanner();
  const [d, setD] = useDraft(event);
  if (!d) return <Sheet open={false} onClose={onClose} title="">{null}</Sheet>;
  const isNew = !d.id;
  const save = () => {
    const title = d.title.trim();
    if (!title) return;
    const clean: CalEvent = {
      ...d,
      title,
      time: d.time || undefined,
      place: d.place?.trim() || undefined,
      note: d.note?.trim() || undefined,
      id: d.id || uid(),
    };
    update((s) => ({
      ...s,
      events: isNew ? [...s.events, clean] : s.events.map((x) => (x.id === clean.id ? clean : x)),
    }));
    if (isNew) showToast("Added to your calendar");
    onClose();
  };
  const del = () => {
    const before = state.events;
    update((s) => ({ ...s, events: s.events.filter((x) => x.id !== d.id) }));
    showToast("Event deleted", () => update((s) => ({ ...s, events: before })));
    onClose();
  };
  return (
    <Sheet
      open={Boolean(event)}
      onClose={onClose}
      title={isNew ? "New event" : "Edit event"}
      footer={<Foot onClose={onClose} form="event-form" disabled={!d.title.trim()} onDelete={isNew ? undefined : del} />}
    >
      <form id="event-form" className="form-grid" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <label className="field">
          <span>What</span>
          <input className="input" value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} placeholder="e.g. Dinner with Meera" autoFocus required />
        </label>
        <div className="form-row">
          <label className="field">
            <span>Day</span>
            <input className="input" type="date" value={d.date} onChange={(e) => setD({ ...d, date: e.target.value || d.date })} />
          </label>
          <label className="field">
            <span>Time (optional)</span>
            <input className="input" type="time" value={d.time ?? ""} onChange={(e) => setD({ ...d, time: e.target.value })} />
          </label>
        </div>
        <label className="field">
          <span>Where (optional)</span>
          <input className="input" value={d.place ?? ""} onChange={(e) => setD({ ...d, place: e.target.value })} />
        </label>
        <label className="field">
          <span>Note (optional)</span>
          <input className="input" value={d.note ?? ""} onChange={(e) => setD({ ...d, note: e.target.value })} />
        </label>
      </form>
    </Sheet>
  );
}

/* ---------- Workout ---------- */

export function blankWorkout(date: string): Workout {
  return { id: "", date, activity: "Walk", minutes: 30, done: false };
}

export function WorkoutSheet({ workout, onClose }: { workout: Workout | null; onClose: () => void }) {
  const { update, showToast, state } = usePlanner();
  const [d, setD] = useDraft(workout);
  if (!d) return <Sheet open={false} onClose={onClose} title="">{null}</Sheet>;
  const isNew = !d.id;
  const save = () => {
    const activity = d.activity.trim();
    if (!activity) return;
    const clean: Workout = {
      ...d,
      activity,
      minutes: Math.max(1, Math.round(d.minutes) || 1),
      time: d.time || undefined,
      note: d.note?.trim() || undefined,
      id: d.id || uid(),
    };
    update((s) => ({
      ...s,
      workouts: isNew ? [...s.workouts, clean] : s.workouts.map((x) => (x.id === clean.id ? clean : x)),
    }));
    if (isNew) showToast("Workout planned");
    onClose();
  };
  const del = () => {
    const before = state.workouts;
    update((s) => ({ ...s, workouts: s.workouts.filter((x) => x.id !== d.id) }));
    showToast("Workout deleted", () => update((s) => ({ ...s, workouts: before })));
    onClose();
  };
  return (
    <Sheet
      open={Boolean(workout)}
      onClose={onClose}
      title={isNew ? "New workout" : "Edit workout"}
      footer={<Foot onClose={onClose} form="workout-form" disabled={!d.activity.trim()} onDelete={isNew ? undefined : del} />}
    >
      <form id="workout-form" className="form-grid" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <div className="field">
          <span className="label">Activity</span>
          <div className="chips" role="group" aria-label="Activity">
            {WORKOUT_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                className="chip"
                aria-pressed={d.activity === t}
                onClick={() => setD({ ...d, activity: t })}
                style={d.activity === t ? { background: "var(--accent)", color: "var(--accent-ink)" } : undefined}
              >
                {t}
              </button>
            ))}
          </div>
          <input
            className="input"
            value={d.activity}
            onChange={(e) => setD({ ...d, activity: e.target.value })}
            aria-label="Activity name"
            placeholder="Or type your own"
          />
        </div>
        <div className="form-row">
          <label className="field">
            <span>Day</span>
            <input className="input" type="date" value={d.date} onChange={(e) => setD({ ...d, date: e.target.value || d.date })} />
          </label>
          <label className="field">
            <span>Time (optional)</span>
            <input className="input" type="time" value={d.time ?? ""} onChange={(e) => setD({ ...d, time: e.target.value })} />
          </label>
        </div>
        <div className="field">
          <span className="label">Minutes</span>
          <div className="chips" role="group" aria-label="Minutes">
            {[15, 20, 30, 45, 60, 90].map((m) => (
              <button
                key={m}
                type="button"
                className="chip tnum"
                aria-pressed={d.minutes === m}
                onClick={() => setD({ ...d, minutes: m })}
                style={d.minutes === m ? { background: "var(--accent)", color: "var(--accent-ink)" } : undefined}
              >
                {m}
              </button>
            ))}
            <input
              className="input tnum"
              inputMode="numeric"
              aria-label="Minutes"
              style={{ width: 90, minHeight: 36, padding: "4px 12px" }}
              value={d.minutes || ""}
              onChange={(e) => setD({ ...d, minutes: Number(e.target.value.replace(/\D/g, "")) || 0 })}
            />
          </div>
        </div>
        <label className="field" style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <input type="checkbox" checked={d.done} onChange={(e) => setD({ ...d, done: e.target.checked })} style={{ width: 20, height: 20 }} />
          <span>Already done</span>
        </label>
      </form>
    </Sheet>
  );
}

/* ---------- Money entry ---------- */

export function TxnSheet({ open, onClose, defaultDate }: { open: boolean; onClose: () => void; defaultDate: string }) {
  const { state, update, showToast } = usePlanner();
  const [kind, setKind] = useState<TxnKind>("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [note, setNote] = useState("");
  const [date, setDate] = useState(defaultDate);
  const [wasOpen, setWasOpen] = useState(open);

  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setAmount("");
      setNote("");
      setDate(defaultDate);
    }
  }

  const value = Number(amount);
  const valid = value > 0 && Number.isFinite(value);
  const cats = kind === "expense" ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  const save = () => {
    if (!valid) return;
    update((s) => ({
      ...s,
      txns: [
        ...s.txns,
        { id: uid(), kind, amount: Math.round(value * 100) / 100, category, note: note.trim() || undefined, date },
      ],
    }));
    showToast(`${kind === "expense" ? "Spending" : "Income"} of ${formatMoney(value, state.settings.currency)} added`);
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={kind === "expense" ? "Add spending" : "Add income"}
      footer={<Foot onClose={onClose} form="txn-form" disabled={!valid} />}
    >
      <form id="txn-form" className="form-grid" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <Segmented
          label="Kind"
          value={kind}
          onChange={(k) => {
            setKind(k);
            setCategory(k === "expense" ? EXPENSE_CATEGORIES[0] : INCOME_CATEGORIES[0]);
          }}
          options={[
            { value: "expense", label: "Spent" },
            { value: "income", label: "Came in" },
          ]}
        />
        <label className="field">
          <span>Amount ({state.settings.currency})</span>
          <input
            className="input tnum"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))}
            placeholder="0"
            autoFocus
            style={{ fontSize: 24, height: 56 }}
          />
        </label>
        <div className="field">
          <span className="label">Category</span>
          <div className="chips" role="group" aria-label="Category">
            {cats.map((c) => (
              <button
                key={c}
                type="button"
                className="chip"
                aria-pressed={category === c}
                onClick={() => setCategory(c)}
                style={category === c ? { background: "var(--accent)", color: "var(--accent-ink)" } : undefined}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
        <div className="form-row">
          <label className="field">
            <span>Note (optional)</span>
            <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Weekly vegetables" />
          </label>
          <label className="field">
            <span>Date</span>
            <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value || defaultDate)} />
          </label>
        </div>
      </form>
    </Sheet>
  );
}
