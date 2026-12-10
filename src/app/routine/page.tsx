"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { CheckRow, DayNav, DaysPicker, Hint, PageHead, Segmented, Sheet } from "@/components/ui";
import { PetalMark } from "@/components/Petal";
import { routineFor, sortRoutine, usePlanner } from "@/lib/store";
import { describeDays, formatLong } from "@/lib/date";
import { uid } from "@/lib/defaults";
import type { RoutineItem, Slot } from "@/lib/types";

const SLOTS: { id: Slot; label: string }[] = [
  { id: "morning", label: "Morning" },
  { id: "afternoon", label: "Afternoon" },
  { id: "evening", label: "Evening" },
];

export default function RoutinePage() {
  const { state, today, toggleDone, update, showToast } = usePlanner();
  const [day, setDay] = useState(today);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<RoutineItem | null>(null);
  const doneSet = new Set(state.done[day] ?? []);

  const remove = (item: RoutineItem) => {
    const before = state.routine;
    update((s) => ({ ...s, routine: s.routine.filter((r) => r.id !== item.id) }));
    showToast(`Removed “${item.title}”`, () => update((s) => ({ ...s, routine: before })));
  };

  return (
    <div className="column">
      <PageHead
        title="Routine"
        sub={editing ? "Add, change or remove the steps of your day." : formatLong(day)}
        actions={
          <>
            {!editing ? <DayNav day={day} onChange={setDay} /> : null}
            {editing ? (
              <button
                type="button"
                className="btn"
                onClick={() =>
                  setForm({ id: "", title: "", slot: "morning", time: "", days: [] })
                }
              >
                <Plus size={18} /> Add step
              </button>
            ) : null}
            <button
              type="button"
              className={`btn ${editing ? "btn-primary" : ""}`}
              onClick={() => setEditing((e) => !e)}
            >
              {editing ? "Done" : (<><Pencil size={16} /> Edit</>)}
            </button>
          </>
        }
      />

      <div className="grid">
        {SLOTS.map(({ id, label }, i) => {
          const items = editing
            ? state.routine.filter((r) => r.slot === id).sort(sortRoutine)
            : routineFor(state, day, id);
          const done = items.filter((r) => doneSet.has(r.id)).length;
          return (
            <section
              key={id}
              id={id}
              className={`panel span-4 rise rise-${i + 2}`}
              aria-labelledby={`${id}-title`}
              style={{ background: `var(--${id}-tint)`, scrollMarginTop: 80 }}
            >
              <div className="panel-head" style={{ alignItems: "center" }}>
                <h2 id={`${id}-title`} className="panel-title">
                  {label}
                </h2>
                {!editing ? (
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span className="small muted tnum">
                      {done} of {items.length}
                    </span>
                    <PetalMark fraction={items.length ? done / items.length : 0} color={`var(--${id})`} size={30} />
                  </div>
                ) : (
                  <span className="count tnum">{items.length}</span>
                )}
              </div>
              <ul className="rows">
                {items.map((r) =>
                  editing ? (
                    <li key={r.id} className="row">
                      <span className="row-main">
                        <span className="row-title">{r.title}</span>
                        <span className="row-sub">
                          {[r.time, describeDays(r.days)].filter(Boolean).join(" · ")}
                        </span>
                      </span>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={`Edit ${r.title}`}
                        onClick={() => setForm(r)}
                      >
                        <Pencil size={17} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn danger"
                        aria-label={`Remove ${r.title}`}
                        onClick={() => remove(r)}
                      >
                        <Trash2 size={17} />
                      </button>
                    </li>
                  ) : (
                    <CheckRow
                      key={r.id}
                      done={doneSet.has(r.id)}
                      onToggle={() => toggleDone(r.id, day)}
                      title={r.title}
                      sub={r.days.length ? describeDays(r.days) : undefined}
                      tint={`var(--${id})`}
                      aside={r.time ? <span className="row-time">{r.time}</span> : null}
                    />
                  ),
                )}
              </ul>
              {items.length === 0 ? (
                <div className="empty">
                  {editing ? "No steps yet." : "Nothing here today. Enjoy the space."}
                </div>
              ) : null}
              {editing ? (
                <button
                  type="button"
                  className="btn btn-quiet btn-sm"
                  style={{ marginTop: 10 }}
                  onClick={() => setForm({ id: "", title: "", slot: id, time: "", days: [] })}
                >
                  <Plus size={16} /> Add to {label.toLowerCase()}
                </button>
              ) : null}
            </section>
          );
        })}
      </div>

      <Hint>
        {editing
          ? "Tap the pencil to change a step, or the bin to remove it. Removed by mistake? Tap Undo."
          : "Tap a circle to tick a step. Use the arrows to look at other days, and Edit to change your routine."}
      </Hint>

      <RoutineForm item={form} onClose={() => setForm(null)} />
    </div>
  );
}

function RoutineForm({ item, onClose }: { item: RoutineItem | null; onClose: () => void }) {
  const { update } = usePlanner();
  const [draft, setDraft] = useState<RoutineItem | null>(item);
  const [prev, setPrev] = useState(item);
  if (item !== prev) {
    setPrev(item);
    setDraft(item);
  }
  if (!draft) return <Sheet open={false} onClose={onClose} title="">{null}</Sheet>;

  const isNew = !draft.id;
  const save = () => {
    const title = draft.title.trim();
    if (!title) return;
    const clean: RoutineItem = { ...draft, title, time: draft.time || undefined, id: draft.id || uid() };
    update((s) => ({
      ...s,
      routine: isNew ? [...s.routine, clean] : s.routine.map((r) => (r.id === clean.id ? clean : r)),
    }));
    onClose();
  };

  return (
    <Sheet
      open={Boolean(item)}
      onClose={onClose}
      title={isNew ? "New step" : "Edit step"}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="routine-form" className="btn btn-primary" disabled={!draft.title.trim()}>
            Save
          </button>
        </>
      }
    >
      <form
        id="routine-form"
        className="form-grid"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <label className="field">
          <span>What is it?</span>
          <input
            className="input"
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            placeholder="e.g. Morning walk"
            autoFocus
            required
          />
        </label>
        <div className="field">
          <span className="label">Part of the day</span>
          <Segmented
            label="Part of the day"
            value={draft.slot}
            onChange={(slot) => setDraft({ ...draft, slot })}
            options={SLOTS.map((s) => ({ value: s.id, label: s.label }))}
          />
        </div>
        <label className="field">
          <span>Time (optional)</span>
          <input
            className="input"
            type="time"
            value={draft.time ?? ""}
            onChange={(e) => setDraft({ ...draft, time: e.target.value })}
          />
        </label>
        <div className="field">
          <span className="label">Which days</span>
          <DaysPicker value={draft.days} onChange={(days) => setDraft({ ...draft, days })} />
          <span className="hint">{describeDays(draft.days)}</span>
        </div>
      </form>
    </Sheet>
  );
}
