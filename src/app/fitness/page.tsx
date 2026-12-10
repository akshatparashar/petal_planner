"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Copy, Minus, Plus } from "lucide-react";
import { CheckRow, Hint, PageHead } from "@/components/ui";
import { PetalMark } from "@/components/Petal";
import { blankWorkout, WorkoutSheet } from "@/components/forms";
import { toggleItem, usePlanner } from "@/lib/store";
import { addDays, formatMonth, fromKey, monthKey, relativeDay, WEEKDAY_SHORT } from "@/lib/date";
import { uid } from "@/lib/defaults";
import type { Workout } from "@/lib/types";

function weekStart(day: string) {
  return addDays(day, -((fromKey(day).getDay() + 6) % 7));
}

function fmtMinutes(m: number) {
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return m % 60 ? `${h} h ${m % 60} min` : `${h} h`;
}

export default function FitnessPage() {
  const { state, today, update, showToast } = usePlanner();
  const [start, setStart] = useState(weekStart(today));
  const [editing, setEditing] = useState<Workout | null>(null);
  const goal = state.settings.workoutGoal;

  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const end = days[6];
  const week = state.workouts.filter((w) => w.date >= start && w.date <= end);
  const doneW = week.filter((w) => w.done);
  const minutes = doneW.reduce((a, w) => a + w.minutes, 0);
  const activeDays = new Set(doneW.map((w) => w.date)).size;
  const planned = week.filter((w) => !w.done).length;
  const isThisWeek = start === weekStart(today);

  const rangeLabel = `${fromKey(start).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} – ${fromKey(end).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`;

  const copyLastWeek = () => {
    const prev = state.workouts.filter((w) => w.date >= addDays(start, -7) && w.date <= addDays(start, -1));
    if (!prev.length) {
      showToast("Nothing planned last week to copy");
      return;
    }
    const before = state.workouts;
    update((s) => ({
      ...s,
      workouts: [...s.workouts, ...prev.map((w) => ({ ...w, id: uid(), date: addDays(w.date, 7), done: false }))],
    }));
    showToast(`${prev.length} workouts copied from last week`, () => update((s) => ({ ...s, workouts: before })));
  };

  const setGoal = (n: number) =>
    update((s) => ({ ...s, settings: { ...s.settings, workoutGoal: Math.max(1, Math.min(14, n)) } }));

  return (
    <div className="column">
      <PageHead
        title="Fitness"
        sub={isThisWeek ? `This week · ${rangeLabel}` : rangeLabel}
        actions={
          <>
            <div className="day-nav" role="group" aria-label="Choose week">
              <button type="button" className="icon-btn" onClick={() => setStart(addDays(start, -7))} aria-label="Previous week">
                <ChevronLeft size={18} />
              </button>
              <button type="button" className="day-nav-label" onClick={() => setStart(weekStart(today))}>
                {isThisWeek ? "This week" : rangeLabel}
              </button>
              <button type="button" className="icon-btn" onClick={() => setStart(addDays(start, 7))} aria-label="Next week">
                <ChevronRight size={18} />
              </button>
            </div>
            <button type="button" className="btn btn-primary" onClick={() => setEditing(blankWorkout(isThisWeek ? today : start))}>
              <Plus size={18} /> Workout
            </button>
          </>
        }
      />

      <section className="panel rise rise-2" style={{ background: "var(--move-tint)" }} aria-labelledby="goal-title">
        <div className="fit-top">
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <PetalMark fraction={Math.min(1, doneW.length / goal)} color="var(--move)" size={64} />
            <div>
              <h2 id="goal-title" className="figure-label">
                Workouts this week
              </h2>
              <p className="big-figure">
                {doneW.length}
                <small>/{goal}</small>
              </p>
              <p className="small muted" style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 4 }}>
                Goal: {goal} a week
                <button type="button" className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => setGoal(goal - 1)} aria-label="Lower goal">
                  <Minus size={15} />
                </button>
                <button type="button" className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => setGoal(goal + 1)} aria-label="Raise goal">
                  <Plus size={15} />
                </button>
              </p>
            </div>
          </div>
          <div className="fit-stats">
            <Stat label="Time moved" value={minutes ? fmtMinutes(minutes) : "0 min"} />
            <Stat label="Active days" value={`${activeDays} of 7`} />
            <Stat label="Still planned" value={String(planned)} />
          </div>
        </div>
      </section>

      <div className="grid" style={{ marginTop: "var(--gap)" }}>
        <section className="panel span-7 rise rise-3" aria-labelledby="log-title">
          <div className="panel-head">
            <h2 id="log-title" className="panel-title">
              Workout log
            </h2>
            <button type="button" className="btn btn-sm" onClick={copyLastWeek}>
              <Copy size={15} /> Copy last week
            </button>
          </div>
          {days.map((d) => {
            const list = state.workouts
              .filter((w) => w.date === d)
              .sort((a, b) => (a.time ?? "99").localeCompare(b.time ?? "99"));
            return (
              <div key={d}>
                <h3 className="group-label">
                  <span style={d === today ? { color: "var(--text)" } : undefined}>
                    {WEEKDAY_SHORT[fromKey(d).getDay()]} {fromKey(d).getDate()}
                    {d === today ? " · Today" : ""}
                  </span>
                  <button
                    type="button"
                    className="btn btn-quiet btn-sm"
                    onClick={() => setEditing(blankWorkout(d))}
                    aria-label={`Add workout on ${relativeDay(d, today)}`}
                  >
                    <Plus size={15} /> Add
                  </button>
                </h3>
                {list.length ? (
                  <ul className="rows">
                    {list.map((w) => (
                      <CheckRow
                        key={w.id}
                        done={w.done}
                        title={w.activity}
                        sub={[w.time, `${w.minutes} min`, w.note].filter(Boolean).join(" · ")}
                        tint="var(--move)"
                        onToggle={() => update((s) => toggleItem(s, { id: w.id, kind: "workout" }, d))}
                        trailing={
                          <button type="button" className="btn btn-quiet btn-sm" onClick={() => setEditing(w)} aria-label={`Edit ${w.activity}`}>
                            Edit
                          </button>
                        }
                      />
                    ))}
                  </ul>
                ) : null}
              </div>
            );
          })}
        </section>

        <div className="span-5 stack rise rise-4">
          <TrainingDays />
          <section className="panel" aria-labelledby="ideas-title">
            <h2 id="ideas-title" className="panel-title" style={{ marginBottom: 8 }}>
              Gentle ideas
            </h2>
            <ul className="small" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.8 }}>
              <li>A 20-minute walk counts. So does stretching.</li>
              <li>Plan your week on Sunday, then copy it next week.</li>
              <li>Missed a day? Move on. The goal is the week, not the day.</li>
            </ul>
          </section>
        </div>
      </div>

      <Hint>Tap a circle when you finish a workout. Plan ahead with Add, and copy last week to repeat a routine.</Hint>

      <WorkoutSheet workout={editing} onClose={() => setEditing(null)} />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="fit-stat">
      <p className="figure-label">{label}</p>
      <p className="tnum" style={{ fontSize: 22 }}>{value}</p>
    </div>
  );
}

function TrainingDays() {
  const { state, today } = usePlanner();
  const [month, setMonth] = useState(monthKey(today));
  const first = `${month}-01`;
  const lead = (fromKey(first).getDay() + 6) % 7;
  const [y, m] = month.split("-").map(Number);
  const count = new Date(y, m, 0).getDate();
  const dayKeyOf = (n: number) => `${month}-${String(n).padStart(2, "0")}`;
  const doneDays = new Set(state.workouts.filter((w) => w.done && w.date.startsWith(month)).map((w) => w.date));
  const plannedDays = new Set(state.workouts.filter((w) => !w.done && w.date.startsWith(month)).map((w) => w.date));
  const total = state.workouts.filter((w) => w.done && w.date.startsWith(month)).reduce((a, w) => a + w.minutes, 0);

  return (
    <section className="panel" aria-labelledby="train-title">
      <div className="panel-head">
        <h2 id="train-title" className="panel-title">
          Training days
        </h2>
        <span className="small muted">{formatMonth(month)}</span>
      </div>
      <div className="mini-cal" role="img" aria-label={`${doneDays.size} training days in ${formatMonth(month)}`}>
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
          <span key={i} className="wd">
            {d}
          </span>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <span key={`b${i}`} />
        ))}
        {Array.from({ length: count }, (_, i) => {
          const k = dayKeyOf(i + 1);
          const cls = doneDays.has(k) ? "done" : plannedDays.has(k) ? "planned" : "";
          return (
            <span key={k} className={`${cls}${k === today ? " today" : ""}`}>
              {i + 1}
            </span>
          );
        })}
      </div>
      <p className="small muted" style={{ marginTop: 12 }}>
        {doneDays.size} days moved{total ? ` · ${fmtMinutes(total)} in total` : ""}. Filled means done, a ring means planned.
      </p>
      <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
        <button type="button" className="btn btn-sm" onClick={() => setMonth(addDays(`${month}-01`, -1).slice(0, 7))}>
          <ChevronLeft size={15} /> Earlier
        </button>
        {month !== monthKey(today) ? (
          <button type="button" className="btn btn-sm" onClick={() => setMonth(monthKey(today))}>
            This month
          </button>
        ) : null}
      </div>
    </section>
  );
}
