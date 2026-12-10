"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, MapPin, Plus } from "lucide-react";
import { CheckRow, Hint, PageHead } from "@/components/ui";
import { blankEvent, blankTask, blankWorkout, EventSheet, TaskSheet, WorkoutSheet } from "@/components/forms";
import { toggleItem, usePlanner } from "@/lib/store";
import { addDays, addMonths, formatLong, formatMonth, fromKey, monthKey, relativeDay } from "@/lib/date";
import type { CalEvent, Task, Workout } from "@/lib/types";

const HEAD = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function CalendarPage() {
  const { state, today, update } = usePlanner();
  const [month, setMonth] = useState(monthKey(today));
  const [day, setDay] = useState(today);
  const [event, setEvent] = useState<CalEvent | null>(null);
  const [task, setTask] = useState<Task | null>(null);
  const [workout, setWorkout] = useState<Workout | null>(null);

  const first = `${month}-01`;
  const lead = (fromKey(first).getDay() + 6) % 7;
  const start = addDays(first, -lead);
  const cells = Array.from({ length: 42 }, (_, i) => addDays(start, i));
  const weeks = cells.slice(35).every((d) => !d.startsWith(month)) ? cells.slice(0, 35) : cells;

  const eventsOn = (d: string) =>
    state.events.filter((e) => e.date === d).sort((a, b) => (a.time ?? "99").localeCompare(b.time ?? "99"));
  const tasksOn = (d: string) => state.tasks.filter((t) => t.date === d);
  const movesOn = (d: string) => state.workouts.filter((w) => w.date === d);

  const dayEvents = eventsOn(day);
  const dayTasks = tasksOn(day);
  const dayMoves = movesOn(day);

  const monthEvents = state.events
    .filter((e) => e.date.startsWith(month))
    .sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? "99").localeCompare(b.time ?? "99"));

  const pickDay = (d: string) => {
    setDay(d);
    if (!d.startsWith(month)) setMonth(monthKey(d));
    if (typeof window !== "undefined" && window.matchMedia("(max-width: 1099px)").matches) {
      document.getElementById("day-plan")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="column">
      <PageHead
        title="Calendar"
        sub={`${monthEvents.length} ${monthEvents.length === 1 ? "event" : "events"} in ${formatMonth(month)}`}
        actions={
          <>
            <div className="day-nav" role="group" aria-label="Choose month">
              <button type="button" className="icon-btn" onClick={() => setMonth(addMonths(month, -1))} aria-label="Previous month">
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                className="day-nav-label"
                onClick={() => {
                  setMonth(monthKey(today));
                  setDay(today);
                }}
              >
                {formatMonth(month)}
              </button>
              <button type="button" className="icon-btn" onClick={() => setMonth(addMonths(month, 1))} aria-label="Next month">
                <ChevronRight size={18} />
              </button>
            </div>
            <button type="button" className="btn btn-primary" onClick={() => setEvent(blankEvent(day))}>
              <Plus size={18} /> Event
            </button>
          </>
        }
      />

      <div className="grid">
        <section className="panel span-8 rise rise-2" aria-label={formatMonth(month)}>
          <div className="cal-head" aria-hidden="true">
            {HEAD.map((h) => (
              <span key={h}>{h}</span>
            ))}
          </div>
          <div className="cal-grid">
            {weeks.map((d) => {
              const ev = eventsOn(d);
              const tk = tasksOn(d);
              const mv = movesOn(d);
              const chips = [
                ...ev.map((e) => ({ id: e.id, label: `${e.time ? e.time + " " : ""}${e.title}`, cls: "" })),
                ...tk.map((t) => ({ id: t.id, label: t.title, cls: "task" })),
                ...mv.map((w) => ({ id: w.id, label: w.activity, cls: "move" })),
              ];
              const other = !d.startsWith(month);
              return (
                <button
                  key={d}
                  type="button"
                  className={`cal-cell${other ? " is-other" : ""}${d === today ? " is-today" : ""}`}
                  aria-pressed={d === day}
                  aria-label={`${formatLong(d)}${chips.length ? `, ${chips.length} planned` : ""}`}
                  onClick={() => pickDay(d)}
                >
                  <span className="cal-num">{fromKey(d).getDate()}</span>
                  {chips.slice(0, 2).map((c) => (
                    <span key={c.id} className={`cal-chip ${c.cls}`}>
                      {c.label}
                    </span>
                  ))}
                  {chips.length > 2 ? <span className="cal-more">+{chips.length - 2} more</span> : null}
                  <span className="cal-dots" aria-hidden="true">
                    {ev.length ? <span style={{ background: "var(--accent)" }} /> : null}
                    {tk.length ? <span style={{ background: "var(--work)" }} /> : null}
                    {mv.length ? <span style={{ background: "var(--move)" }} /> : null}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="small muted" style={{ display: "flex", gap: 14, flexWrap: "wrap", marginTop: 12 }}>
            <Key color="var(--accent)" label="Events" />
            <Key color="var(--work)" label="Work tasks" />
            <Key color="var(--move)" label="Workouts" />
          </p>
        </section>

        <div className="span-4 stack rise rise-3" id="day-plan" style={{ scrollMarginTop: 70 }}>
          <section className="panel" aria-labelledby="day-title">
            <div className="panel-head">
              <h2 id="day-title" className="panel-title">
                {relativeDay(day, today) === formatLong(day) ? formatLong(day) : `${relativeDay(day, today)}, ${fromKey(day).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}`}
              </h2>
            </div>

            <p className="sub-head">
              <span>Events</span>
              <button type="button" className="link" style={{ border: 0, background: "none" }} onClick={() => setEvent(blankEvent(day))}>
                Add
              </button>
            </p>
            {dayEvents.length ? (
              <ul className="rows">
                {dayEvents.map((e) => (
                  <li key={e.id}>
                    <button type="button" className="row check-row" onClick={() => setEvent(e)}>
                      <span className="row-time" style={{ minWidth: 44 }}>{e.time ?? "All day"}</span>
                      <span className="row-main">
                        <span className="row-title">{e.title}</span>
                        {e.place ? (
                          <span className="row-sub" style={{ display: "flex", alignItems: "center", gap: 4 }}>
                            <MapPin size={12} aria-hidden="true" /> {e.place}
                          </span>
                        ) : null}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="small muted">No events.</p>
            )}

            <p className="sub-head" style={{ marginTop: 18 }}>
              <span>Work</span>
              <button type="button" className="link" style={{ border: 0, background: "none" }} onClick={() => setTask(blankTask(day))}>
                Add
              </button>
            </p>
            {dayTasks.length ? (
              <ul className="rows">
                {dayTasks.map((t) => (
                  <CheckRow
                    key={t.id}
                    done={t.done}
                    title={t.title}
                    sub={t.time}
                    tint="var(--work)"
                    onToggle={() => update((s) => toggleItem(s, { id: t.id, kind: "task" }, day))}
                  />
                ))}
              </ul>
            ) : (
              <p className="small muted">No tasks.</p>
            )}

            <p className="sub-head" style={{ marginTop: 18 }}>
              <span>Workouts</span>
              <button type="button" className="link" style={{ border: 0, background: "none" }} onClick={() => setWorkout(blankWorkout(day))}>
                Add
              </button>
            </p>
            {dayMoves.length ? (
              <ul className="rows">
                {dayMoves.map((w) => (
                  <CheckRow
                    key={w.id}
                    done={w.done}
                    title={w.activity}
                    sub={[w.time, `${w.minutes} min`].filter(Boolean).join(" · ")}
                    tint="var(--move)"
                    onToggle={() => update((s) => toggleItem(s, { id: w.id, kind: "workout" }, day))}
                  />
                ))}
              </ul>
            ) : (
              <p className="small muted">No workouts.</p>
            )}
          </section>

          <section className="panel" aria-labelledby="month-title">
            <div className="panel-head">
              <h2 id="month-title" className="panel-title">
                This month&apos;s highlights
              </h2>
            </div>
            {monthEvents.length ? (
              <ul className="rows">
                {monthEvents.slice(0, 8).map((e) => (
                  <li key={e.id}>
                    <button type="button" className="row check-row" onClick={() => pickDay(e.date)}>
                      <span className="row-main">
                        <span className="row-title">{e.title}</span>
                        <span className="row-sub">
                          {relativeDay(e.date, today)}
                          {e.time ? ` · ${e.time}` : ""}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="small muted">No events this month yet. Birthdays, trips and appointments belong here.</p>
            )}
          </section>
        </div>
      </div>

      <Hint>Tap a day to see and add its plans. Tap an event to change it. Tasks and workouts can be ticked right here.</Hint>

      <EventSheet event={event} onClose={() => setEvent(null)} />
      <TaskSheet task={task} onClose={() => setTask(null)} />
      <WorkoutSheet workout={workout} onClose={() => setWorkout(null)} />
    </div>
  );
}

function Key({ color, label }: { color: string; label: string }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
      <span style={{ width: 9, height: 9, borderRadius: 5, background: color }} aria-hidden="true" /> {label}
    </span>
  );
}
