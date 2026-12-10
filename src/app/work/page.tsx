"use client";

import { useState } from "react";
import { ArrowRight, CornerDownLeft, MoreHorizontal, Plus } from "lucide-react";
import { CheckRow, DayNav, Hint, PageHead, Segmented } from "@/components/ui";
import { PetalMark } from "@/components/Petal";
import { PRIORITIES, TaskSheet } from "@/components/forms";
import { tasksFor, usePlanner } from "@/lib/store";
import { addDays, formatLong, relativeDay } from "@/lib/date";
import { uid } from "@/lib/defaults";
import type { Priority, Task } from "@/lib/types";

export default function WorkPage() {
  const { state, today, update, showToast } = usePlanner();
  const [day, setDay] = useState(today);
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("");
  const [priority, setPriority] = useState<Priority>("none");
  const [editing, setEditing] = useState<Task | null>(null);

  const list = tasksFor(state, day);
  const done = list.filter((t) => t.done).length;
  const carried = day === today ? state.tasks.filter((t) => !t.done && t.date < today).sort((a, b) => a.date.localeCompare(b.date)) : [];
  const upcoming = Array.from({ length: 7 }, (_, i) => addDays(day, i + 1))
    .map((d) => ({ d, tasks: tasksFor(state, d).filter((t) => !t.done) }))
    .filter((x) => x.tasks.length);

  const toggle = (t: Task) =>
    update((s) => ({ ...s, tasks: s.tasks.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)) }));
  const moveTo = (ids: string[], date: string) =>
    update((s) => ({ ...s, tasks: s.tasks.map((x) => (ids.includes(x.id) ? { ...x, date } : x)) }));

  const add = () => {
    const t = title.trim();
    if (!t) return;
    update((s) => ({
      ...s,
      tasks: [...s.tasks, { id: uid(), title: t, date: day, time: time || undefined, priority, done: false }],
    }));
    setTitle("");
    setTime("");
    setPriority("none");
  };

  const sub = (t: Task) =>
    [t.time, t.note].filter(Boolean).join(" · ") || undefined;

  return (
    <div className="column">
      <PageHead
        title="Work"
        sub={
          list.length ? (
            <>
              {formatLong(day)} · <strong className="tnum">{done} of {list.length}</strong> done
            </>
          ) : (
            formatLong(day)
          )
        }
        actions={<DayNav day={day} onChange={setDay} />}
      />

      <div className="grid">
        <div className="span-7 stack">
          <section className="panel rise rise-2" aria-labelledby="add-task">
            <h2 id="add-task" className="panel-title" style={{ marginBottom: 12 }}>
              Add a task for {relativeDay(day, today).toLowerCase()}
            </h2>
            <form
              className="form-grid"
              onSubmit={(e) => {
                e.preventDefault();
                add();
              }}
            >
              <div style={{ display: "flex", gap: 8 }}>
                <label className="sr-only" htmlFor="task-title">
                  Task
                </label>
                <input
                  id="task-title"
                  className="input"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="What needs doing?"
                  enterKeyHint="done"
                  style={{ flex: 1, minWidth: 0 }}
                />
                <label className="sr-only" htmlFor="task-time">
                  Time
                </label>
                <input
                  id="task-time"
                  className="input"
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  style={{ width: 120, flex: "none" }}
                />
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <Segmented label="Priority" value={priority} onChange={setPriority} options={PRIORITIES} />
                <button type="submit" className="btn btn-primary" disabled={!title.trim()} style={{ marginLeft: "auto" }}>
                  <Plus size={18} /> Add task
                </button>
              </div>
            </form>
          </section>

          <section className="panel rise rise-3" style={{ background: "var(--work-tint)" }} aria-labelledby="agenda-title">
            <div className="panel-head">
              <h2 id="agenda-title" className="panel-title">
                {day === today ? "Today's agenda" : `Agenda for ${relativeDay(day, today)}`}
                <span className="count tnum">{list.length - done} left</span>
              </h2>
              <PetalMark fraction={list.length ? done / list.length : 0} color="var(--work)" size={30} />
            </div>
            {list.length ? (
              <ul className="rows">
                {list.map((t) => (
                  <CheckRow
                    key={t.id}
                    done={t.done}
                    onToggle={() => toggle(t)}
                    title={t.title}
                    sub={sub(t)}
                    tint="var(--work)"
                    aside={<span className={`prio prio-${t.priority}`} title={`${t.priority} priority`} style={{ marginRight: 6 }} />}
                    trailing={
                      <span style={{ display: "flex" }}>
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label={`Move ${t.title} to the next day`}
                          title="Move to the next day"
                          onClick={() => {
                            moveTo([t.id], addDays(day, 1));
                            showToast("Moved to the next day", () => moveTo([t.id], day));
                          }}
                        >
                          <ArrowRight size={17} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label={`Edit ${t.title}`}
                          title="Edit"
                          onClick={() => setEditing(t)}
                        >
                          <MoreHorizontal size={18} />
                        </button>
                      </span>
                    }
                  />
                ))}
              </ul>
            ) : (
              <div className="empty">
                <strong>A clear day</strong>
                Add a task above, or tap + from anywhere.
              </div>
            )}
          </section>
        </div>

        <div className="span-5 stack rise rise-4">
          {day === today ? (
            <section className="panel" aria-labelledby="carried-title">
              <div className="panel-head">
                <h2 id="carried-title" className="panel-title">
                  Carried over <span className="count tnum">{carried.length}</span>
                </h2>
                {carried.length > 1 ? (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      const ids = carried.map((t) => t.id);
                      const before = state.tasks;
                      moveTo(ids, today);
                      showToast(`${ids.length} moved to today`, () => update((s) => ({ ...s, tasks: before })));
                    }}
                  >
                    Move all to today
                  </button>
                ) : null}
              </div>
              {carried.length ? (
                <ul className="rows">
                  {carried.map((t) => (
                    <CheckRow
                      key={t.id}
                      done={false}
                      onToggle={() => toggle(t)}
                      title={t.title}
                      sub={`From ${relativeDay(t.date, today)}`}
                      tint="var(--work)"
                      trailing={
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => moveTo([t.id], today)}
                          aria-label={`Move ${t.title} to today`}
                        >
                          <CornerDownLeft size={15} /> Today
                        </button>
                      }
                    />
                  ))}
                </ul>
              ) : (
                <p className="small muted">Nothing left over from earlier days.</p>
              )}
            </section>
          ) : null}

          <section className="panel" aria-labelledby="next-title">
            <div className="panel-head">
              <h2 id="next-title" className="panel-title">
                Next 7 days
              </h2>
            </div>
            {upcoming.length ? (
              upcoming.map(({ d, tasks }) => (
                <div key={d}>
                  <h3 className="group-label">
                    <button type="button" className="group-toggle" onClick={() => setDay(d)}>
                      {relativeDay(d, today)}
                    </button>
                    <span className="small tnum">{tasks.length}</span>
                  </h3>
                  <ul className="rows">
                    {tasks.map((t) => (
                      <li key={t.id} className="row" style={{ minHeight: 48 }}>
                        <span className={`prio prio-${t.priority}`} />
                        <button
                          type="button"
                          className="row-main"
                          style={{ border: 0, background: "none", textAlign: "left", padding: 0 }}
                          onClick={() => setEditing(t)}
                        >
                          <span className="row-title">{t.title}</span>
                          {t.time ? <span className="row-sub">{t.time}</span> : null}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))
            ) : (
              <p className="small muted">Nothing planned for the next week yet.</p>
            )}
          </section>

          <section className="panel" aria-label="Priority key">
            <p className="small muted" style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
              {PRIORITIES.map((p) => (
                <span key={p.value} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <span className={`prio prio-${p.value}`} /> {p.label}
                </span>
              ))}
            </p>
          </section>
        </div>
      </div>

      <Hint>
        Tap a circle to finish a task. The arrow moves it to the next day, and the dots button edits or deletes it. Unfinished
        tasks wait for you under Carried over.
      </Hint>

      <TaskSheet task={editing} onClose={() => setEditing(null)} />
    </div>
  );
}
