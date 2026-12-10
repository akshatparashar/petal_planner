"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Check, ChevronLeft, ChevronRight, Info, X } from "lucide-react";
import { usePlanner } from "@/lib/store";
import { addDays, relativeDay, WEEKDAY_LETTER, WEEKDAY_SHORT } from "@/lib/date";

/* ---------- Page header ---------- */
export function PageHead({
  title,
  sub,
  actions,
}: {
  title: ReactNode;
  sub?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="page-head rise">
      <div>
        <h1 className="page-title">{title}</h1>
        {sub ? <p className="page-sub">{sub}</p> : null}
      </div>
      {actions ? <div className="head-actions">{actions}</div> : null}
    </header>
  );
}

/* ---------- Tick row ---------- */
export function CheckRow({
  done,
  onToggle,
  title,
  sub,
  aside,
  tint,
  trailing,
}: {
  done: boolean;
  onToggle: () => void;
  title: string;
  sub?: ReactNode;
  aside?: ReactNode;
  tint?: string;
  trailing?: ReactNode;
}) {
  return (
    <li className={trailing ? "row-with-trailing" : undefined}>
      <button
        type="button"
        className={`row check-row${done ? " is-done" : ""}`}
        aria-pressed={done}
        onClick={() => {
          if (!done && typeof navigator !== "undefined" && "vibrate" in navigator) {
            try {
              navigator.vibrate(8);
            } catch {
              /* not supported */
            }
          }
          onToggle();
        }}
        style={tint ? ({ "--tick": tint } as React.CSSProperties) : undefined}
      >
        <span className="tick" aria-hidden="true">
          <Check size={15} strokeWidth={3} />
        </span>
        <span className="row-main">
          <span className="row-title">{title}</span>
          {sub ? <span className="row-sub">{sub}</span> : null}
        </span>
        {aside}
      </button>
      {trailing}
    </li>
  );
}

/* ---------- Sheet (modal dialog) ---------- */
export function Sheet({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-label={title}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      {open ? (
        <>
          <div className="sheet-head">
            <h2 className="sheet-title">{title}</h2>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
              <X size={20} />
            </button>
          </div>
          <div className="sheet-body">{children}</div>
          {footer ? <div className="sheet-foot">{footer}</div> : null}
        </>
      ) : null}
    </dialog>
  );
}

/* ---------- Toast ---------- */
export function ToastHost() {
  const { toast, dismissToast } = usePlanner();
  return (
    <div aria-live="polite" role="status">
      {toast ? (
        <div className="toast" key={toast.id}>
          <span>{toast.message}</span>
          {toast.undo ? (
            <button
              type="button"
              onClick={() => {
                toast.undo?.();
                dismissToast();
              }}
            >
              Undo
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/* ---------- Day switcher ---------- */
export function DayNav({ day, onChange }: { day: string; onChange: (d: string) => void }) {
  const { today } = usePlanner();
  return (
    <div className="day-nav" role="group" aria-label="Choose day">
      <button
        type="button"
        className="icon-btn"
        onClick={() => onChange(addDays(day, -1))}
        aria-label="Previous day"
      >
        <ChevronLeft size={18} />
      </button>
      <button
        type="button"
        className="day-nav-label"
        onClick={() => onChange(today)}
        title="Back to today"
      >
        {relativeDay(day, today)}
      </button>
      <button
        type="button"
        className="icon-btn"
        onClick={() => onChange(addDays(day, 1))}
        aria-label="Next day"
      >
        <ChevronRight size={18} />
      </button>
    </div>
  );
}

/* ---------- Weekday picker ---------- */
export function DaysPicker({ value, onChange }: { value: number[]; onChange: (v: number[]) => void }) {
  const order = [1, 2, 3, 4, 5, 6, 0];
  return (
    <div className="days" role="group" aria-label="Days">
      {order.map((d) => {
        const on = value.length === 0 || value.includes(d);
        return (
          <button
            key={d}
            type="button"
            className="day-chip"
            aria-pressed={on}
            aria-label={WEEKDAY_SHORT[d]}
            onClick={() => {
              const current = value.length === 0 ? [0, 1, 2, 3, 4, 5, 6] : value;
              const next = current.includes(d) ? current.filter((x) => x !== d) : [...current, d];
              if (next.length === 0) return;
              onChange(next.length === 7 ? [] : next.sort());
            }}
          >
            {WEEKDAY_LETTER[d]}
          </button>
        );
      })}
    </div>
  );
}

/* ---------- Segmented ---------- */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Loading() {
  return (
    <div className="column" aria-busy="true" aria-label="Loading">
      <div className="skeleton" style={{ height: 56, width: "50%", marginBottom: 28 }} />
      <div className="skeleton" style={{ height: 220, marginBottom: 16 }} />
      <div className="skeleton" style={{ height: 320 }} />
    </div>
  );
}

/* ---------- A one-line explanation at the foot of a page ---------- */
export function Hint({ children }: { children: ReactNode }) {
  return (
    <p className="hint-line">
      <Info size={15} aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}
