"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  Briefcase,
  CalendarDays,
  Dumbbell,
  NotebookPen,
  Plus,
  ShoppingBasket,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { Sheet } from "./ui";
import {
  blankEvent,
  blankTask,
  blankWorkout,
  EventSheet,
  TaskSheet,
  TxnSheet,
  WorkoutSheet,
} from "./forms";
import { usePlanner } from "@/lib/store";
import { uid } from "@/lib/defaults";
import type { CalEvent, Task, Workout } from "@/lib/types";

type Kind = "task" | "event" | "workout" | "spend" | "grocery" | "reminder" | "note";

const KINDS: { id: Kind; label: string; Icon: LucideIcon; tint: string }[] = [
  { id: "task", label: "Task", Icon: Briefcase, tint: "var(--work-tint)" },
  { id: "event", label: "Event", Icon: CalendarDays, tint: "var(--evening-tint)" },
  { id: "spend", label: "Spending", Icon: Wallet, tint: "var(--afternoon-tint)" },
  { id: "grocery", label: "Grocery", Icon: ShoppingBasket, tint: "var(--move-tint)" },
  { id: "workout", label: "Workout", Icon: Dumbbell, tint: "var(--morning-tint)" },
  { id: "reminder", label: "Reminder", Icon: Bell, tint: "var(--care-tint)" },
  { id: "note", label: "Note", Icon: NotebookPen, tint: "var(--surface-2)" },
];

export function QuickAdd() {
  const { today, update, showToast } = usePlanner();
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const [task, setTask] = useState<Task | null>(null);
  const [event, setEvent] = useState<CalEvent | null>(null);
  const [workout, setWorkout] = useState<Workout | null>(null);
  const [spend, setSpend] = useState(false);
  const [simple, setSimple] = useState<null | "grocery" | "reminder">(null);
  const [text, setText] = useState("");

  const pick = (k: Kind) => {
    setMenu(false);
    if (k === "task") setTask(blankTask(today));
    if (k === "event") setEvent(blankEvent(today));
    if (k === "workout") setWorkout(blankWorkout(today));
    if (k === "spend") setSpend(true);
    if (k === "grocery" || k === "reminder") {
      setText("");
      setSimple(k);
    }
    if (k === "note") {
      const id = uid();
      update((s) => ({ ...s, notes: [{ id, title: "", body: "", pinned: false, updatedAt: Date.now() }, ...s.notes] }));
      router.push(`/notes?id=${id}`);
    }
  };

  const saveSimple = () => {
    const t = text.trim();
    if (!t) return;
    if (simple === "grocery") {
      update((s) => {
        const known = s.groceries.find((g) => g.name.toLowerCase() === t.toLowerCase());
        return {
          ...s,
          groceries: [
            ...s.groceries.filter((g) => !(g.done && g.name.toLowerCase() === t.toLowerCase())),
            { id: uid(), name: t, aisle: known?.aisle ?? "Other", done: false, addedAt: Date.now() },
          ],
        };
      });
      showToast(`${t} added to Groceries`);
    } else {
      update((s) => ({ ...s, reminders: [...s.reminders, { id: uid(), title: t, createdAt: Date.now() }] }));
      showToast("Reminder added to Today");
    }
    setText("");
  };

  return (
    <>
      <button type="button" className="fab" aria-label="Add something" onClick={() => setMenu(true)}>
        <Plus size={26} strokeWidth={2.2} />
      </button>
      <button type="button" className="btn btn-primary side-add" onClick={() => setMenu(true)}>
        <Plus size={18} /> Add
      </button>

      <Sheet open={menu} onClose={() => setMenu(false)} title="What would you like to add?">
        <div className="quick-grid">
          {KINDS.map(({ id, label, Icon, tint }) => (
            <button key={id} type="button" className="quick-item" onClick={() => pick(id)}>
              <span className="quick-icon" style={{ background: tint }} aria-hidden="true">
                <Icon size={22} strokeWidth={1.75} />
              </span>
              {label}
            </button>
          ))}
        </div>
      </Sheet>

      <TaskSheet task={task} onClose={() => setTask(null)} />
      <EventSheet event={event} onClose={() => setEvent(null)} />
      <WorkoutSheet workout={workout} onClose={() => setWorkout(null)} />
      <TxnSheet open={spend} onClose={() => setSpend(false)} defaultDate={today} />

      <Sheet
        open={simple !== null}
        onClose={() => setSimple(null)}
        title={simple === "grocery" ? "Add to groceries" : "New reminder"}
        footer={
          <>
            <button type="button" className="btn" onClick={() => setSimple(null)}>
              Done
            </button>
            <button type="submit" form="simple-form" className="btn btn-primary" disabled={!text.trim()}>
              Add
            </button>
          </>
        }
      >
        <form
          id="simple-form"
          className="form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            saveSimple();
          }}
        >
          <label className="field">
            <span>{simple === "grocery" ? "Item" : "Remind me to…"}</span>
            <input
              className="input"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={simple === "grocery" ? "e.g. Oat milk" : "e.g. Call the dentist"}
              autoFocus
              enterKeyHint="done"
            />
          </label>
          <p className="hint">
            {simple === "grocery"
              ? "Add as many as you like. Press enter after each one."
              : "Reminders stay on Today until you tick them."}
          </p>
        </form>
      </Sheet>
    </>
  );
}
