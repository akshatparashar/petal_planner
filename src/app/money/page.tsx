"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Banknote,
  Bus,
  ChevronLeft,
  ChevronRight,
  Circle,
  Droplet,
  Gift,
  HeartPulse,
  Home,
  Plus,
  Receipt,
  ShoppingBag,
  ShoppingBasket,
  Trash2,
  Utensils,
  type LucideIcon,
} from "lucide-react";
import { CheckRow, Hint, PageHead, Sheet } from "@/components/ui";
import { TxnSheet } from "@/components/forms";
import { formatMoney, usePlanner } from "@/lib/store";
import { addMonths, formatMonth, monthKey, relativeDay } from "@/lib/date";
import { EXPENSE_CATEGORIES, uid } from "@/lib/defaults";
import type { Bill, Txn } from "@/lib/types";

const ICONS: Record<string, LucideIcon> = {
  Groceries: ShoppingBasket,
  "Eating out": Utensils,
  "Beauty & care": Droplet,
  Home: Home,
  Bills: Receipt,
  Transport: Bus,
  Health: HeartPulse,
  Shopping: ShoppingBag,
  Gifts: Gift,
  Salary: Banknote,
  Freelance: Banknote,
  Gift: Gift,
};

export default function MoneyPage() {
  const { state, today, update, showToast } = usePlanner();
  const [month, setMonth] = useState(monthKey(today));
  const [adding, setAdding] = useState(false);
  const { currency, monthlyBudget } = state.settings;
  const fmt = (n: number) => formatMoney(n, currency);

  const txns = state.txns
    .filter((t) => t.date.startsWith(month))
    .sort((a, b) => b.date.localeCompare(a.date));
  const spent = txns.filter((t) => t.kind === "expense").reduce((a, t) => a + t.amount, 0);
  const income = txns.filter((t) => t.kind === "income").reduce((a, t) => a + t.amount, 0);
  const left = monthlyBudget - spent;
  const isCurrent = month === monthKey(today);

  const byCat = EXPENSE_CATEGORIES.map((c) => ({
    name: c,
    total: txns.filter((t) => t.kind === "expense" && t.category === c).reduce((a, t) => a + t.amount, 0),
  }))
    .filter((c) => c.total > 0)
    .sort((a, b) => b.total - a.total);
  const maxCat = byCat[0]?.total ?? 0;

  const byDay = txns.reduce<Record<string, Txn[]>>((acc, t) => {
    (acc[t.date] ||= []).push(t);
    return acc;
  }, {});

  const remove = (t: Txn) => {
    const before = state.txns;
    update((s) => ({ ...s, txns: s.txns.filter((x) => x.id !== t.id) }));
    showToast("Entry removed", () => update((s) => ({ ...s, txns: before })));
  };

  // Days left in the month, for a gentle daily allowance.
  const [y, m] = month.split("-").map(Number);
  const daysInMonth = new Date(y, m, 0).getDate();
  const daysLeft = isCurrent ? daysInMonth - Number(today.slice(8)) + 1 : 0;
  const perDay = isCurrent && left > 0 ? left / daysLeft : 0;

  return (
    <div className="column">
      <PageHead
        title="Money"
        sub={
          isCurrent ? (
            left >= 0 ? (
              <>
                <strong className="tnum">{fmt(left)}</strong> left this month
                {perDay ? <> · about {fmt(Math.floor(perDay))} a day for {daysLeft} days</> : null}
              </>
            ) : (
              <>
                <strong style={{ color: "var(--negative)" }} className="tnum">
                  {fmt(-left)} over
                </strong>{" "}
                this month&apos;s budget
              </>
            )
          ) : (
            formatMonth(month)
          )
        }
        actions={
          <>
            <div className="day-nav" role="group" aria-label="Choose month">
              <button
                type="button"
                className="icon-btn"
                onClick={() => setMonth(addMonths(month, -1))}
                aria-label="Previous month"
              >
                <ChevronLeft size={18} />
              </button>
              <button type="button" className="day-nav-label" onClick={() => setMonth(monthKey(today))}>
                {formatMonth(month)}
              </button>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setMonth(addMonths(month, 1))}
                aria-label="Next month"
              >
                <ChevronRight size={18} />
              </button>
            </div>
            <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>
              <Plus size={18} /> Add entry
            </button>
          </>
        }
      />

      <div className="figures rise rise-2">
        <div className="figure-tile">
          <p className="figure-label">Spent</p>
          <p className="figure">{fmt(spent)}</p>
        </div>
        <div className="figure-tile">
          <p className="figure-label">Budget</p>
          <p className="figure">{fmt(monthlyBudget)}</p>
          <Link href="/settings" className="link small">
            Change
          </Link>
        </div>
        <div className="figure-tile">
          <p className="figure-label">{left >= 0 ? "Left to spend" : "Over budget"}</p>
          <p className="figure" style={left < 0 ? { color: "var(--negative)" } : undefined}>
            {fmt(Math.abs(left))}
          </p>
        </div>
        <div className="figure-tile">
          <p className="figure-label">Came in</p>
          <p className="figure">{fmt(income)}</p>
        </div>
      </div>

      <div className="grid" style={{ marginTop: "var(--gap)" }}>
        <section className="panel span-7 rise rise-3" aria-labelledby="txn-title">
          <div className="panel-head">
            <h2 id="txn-title" className="panel-title">
              Entries <span className="count tnum">{txns.length}</span>
            </h2>
          </div>
          {Object.entries(byDay).map(([day, list]) => (
            <div key={day}>
              <h3 className="group-label">
                <span>{relativeDay(day, today)}</span>
                <DayTotal list={list} fmt={fmt} />
              </h3>
              <ul className="rows">
                {list.map((t) => {
                  const Icon = ICONS[t.category] ?? Circle;
                  return (
                    <li key={t.id} className="row">
                      <span className="cat-mark" aria-hidden="true">
                        <Icon size={17} strokeWidth={1.75} />
                      </span>
                      <span className="row-main">
                        <span className="row-title">{t.note || t.category}</span>
                        <span className="row-sub">{t.note ? t.category : t.kind === "income" ? "Income" : "Spending"}</span>
                      </span>
                      <span className={`txn-amount${t.kind === "income" ? " income" : ""}`}>
                        {t.kind === "income" ? "+ " : ""}
                        {fmt(t.amount)}
                      </span>
                      <button
                        type="button"
                        className="icon-btn danger"
                        aria-label={`Remove ${t.note || t.category}`}
                        onClick={() => remove(t)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          {txns.length === 0 ? (
            <div className="empty">
              <strong>No entries for {formatMonth(month)}</strong>
              Add what you spend as you go. It only takes a few seconds.
            </div>
          ) : null}
        </section>

        <div className="span-5 stack rise rise-4 phone-first">
          <Bills month={month} />
          <section className="panel" aria-labelledby="budget-title">
            <div className="panel-head">
              <h2 id="budget-title" className="panel-title">
                Budget used
              </h2>
              <span className="small muted tnum">
                {monthlyBudget ? Math.round((spent / monthlyBudget) * 100) : 0}%
              </span>
            </div>
            <div
              className={`budget-bar${left < 0 ? " over" : ""}`}
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={monthlyBudget}
              aria-valuenow={Math.min(spent, monthlyBudget)}
              aria-label="Budget used"
              style={{ marginTop: 0 }}
            >
              <div style={{ transform: `scaleX(${monthlyBudget ? Math.min(1, spent / monthlyBudget) : 0})` }} />
            </div>
            <p className="small muted tnum" style={{ marginTop: 10 }}>
              {fmt(spent)} of {fmt(monthlyBudget)}
            </p>
          </section>

          <section className="panel" aria-labelledby="cat-title">
            <div className="panel-head">
              <h2 id="cat-title" className="panel-title">
                Where it went
              </h2>
            </div>
            {byCat.length ? (
              <ul className="cat-list">
                {byCat.map((c) => (
                  <li key={c.name} className="cat-row">
                    <span>{c.name}</span>
                    <span className="tnum">
                      {fmt(c.total)}{" "}
                      <span className="muted small">{Math.round((c.total / spent) * 100)}%</span>
                    </span>
                    <span className="bar" aria-hidden="true">
                      <div style={{ transform: `scaleX(${c.total / maxCat})` }} />
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="small muted">Your spending by category shows here once you add entries.</p>
            )}
          </section>
        </div>
      </div>

      <Hint>
        Add spending with the button at the top or the + button. Tick a bill when you pay it and it counts as spent this
        month. Tap a bill&apos;s name to change it.
      </Hint>

      <TxnSheet open={adding} onClose={() => setAdding(false)} defaultDate={isCurrent ? today : `${month}-01`} />
    </div>
  );
}

function DayTotal({ list, fmt }: { list: Txn[]; fmt: (n: number) => string }) {
  const out = list.filter((t) => t.kind === "expense").reduce((a, t) => a + t.amount, 0);
  const inc = list.filter((t) => t.kind === "income").reduce((a, t) => a + t.amount, 0);
  return (
    <span className="small tnum">
      {out ? `${fmt(out)} spent` : null}
      {out && inc ? " · " : null}
      {inc ? <span style={{ color: "var(--positive)" }}>+ {fmt(inc)}</span> : null}
    </span>
  );
}

function ordinal(n: number) {
  if (n % 100 >= 11 && n % 100 <= 13) return "th";
  return ["th", "st", "nd", "rd"][n % 10] ?? "th";
}

function Bills({ month }: { month: string }) {
  const { state, today, update, showToast } = usePlanner();
  const [editing, setEditing] = useState<Bill | null>(null);
  const fmt = (n: number) => formatMoney(n, state.settings.currency);
  const [y, m] = month.split("-").map(Number);
  const daysIn = new Date(y, m, 0).getDate();
  const dueDate = (b: Bill) => `${month}-${String(Math.min(b.dueDay, daysIn)).padStart(2, "0")}`;
  const paidTxn = (b: Bill) => state.txns.find((t) => t.billId === b.id && t.date.startsWith(month));
  const bills = [...state.bills].sort((a, b) => a.dueDay - b.dueDay);
  const paidCount = bills.filter((b) => paidTxn(b)).length;
  const total = bills.reduce((a, b) => a + b.amount, 0);
  const unpaid = bills.filter((b) => !paidTxn(b)).reduce((a, b) => a + b.amount, 0);

  const toggle = (b: Bill) => {
    const t = paidTxn(b);
    if (t) {
      update((s) => ({ ...s, txns: s.txns.filter((x) => x.id !== t.id) }));
    } else {
      update((s) => ({
        ...s,
        txns: [
          ...s.txns,
          {
            id: uid(),
            kind: "expense",
            amount: b.amount,
            category: b.category,
            note: b.name,
            date: month === today.slice(0, 7) ? today : dueDate(b),
            billId: b.id,
          },
        ],
      }));
      showToast(`${b.name} marked as paid`);
    }
  };

  return (
    <section className="panel" aria-labelledby="bills-title">
      <div className="panel-head">
        <h2 id="bills-title" className="panel-title">
          Monthly bills <span className="count tnum">{paidCount} of {bills.length} paid</span>
        </h2>
        <button
          type="button"
          className="link"
          style={{ border: 0, background: "none" }}
          onClick={() => setEditing({ id: "", name: "", amount: 0, dueDay: 1, category: "Bills" })}
        >
          Add bill
        </button>
      </div>
      {bills.length ? (
        <ul className="rows">
          {bills.map((b) => {
            const paid = Boolean(paidTxn(b));
            const late = !paid && dueDate(b) < today;
            return (
              <CheckRow
                key={b.id}
                done={paid}
                title={b.name}
                tint="var(--accent)"
                onToggle={() => toggle(b)}
                sub={
                  paid ? (
                    "Paid"
                  ) : late ? (
                    <span style={{ color: "var(--negative)" }}>Was due on the {b.dueDay}{ordinal(b.dueDay)}</span>
                  ) : (
                    `Due on the ${b.dueDay}${ordinal(b.dueDay)}`
                  )
                }
                aside={<span className="txn-amount" style={{ paddingRight: 4 }}>{fmt(b.amount)}</span>}
                trailing={
                  <button type="button" className="btn btn-quiet btn-sm" onClick={() => setEditing(b)} aria-label={`Edit ${b.name}`}>
                    Edit
                  </button>
                }
              />
            );
          })}
        </ul>
      ) : (
        <p className="small muted">Add rent, electricity, phone and other bills that come every month.</p>
      )}
      {bills.length ? (
        <p className="small muted tnum" style={{ marginTop: 10 }}>
          {fmt(total)} a month · {unpaid ? `${fmt(unpaid)} still to pay` : "all paid"}
        </p>
      ) : null}
      <BillSheet bill={editing} onClose={() => setEditing(null)} />
    </section>
  );
}

function BillSheet({ bill, onClose }: { bill: Bill | null; onClose: () => void }) {
  const { state, update, showToast } = usePlanner();
  const [d, setD] = useState<Bill | null>(bill);
  const [amount, setAmount] = useState("");
  const [prev, setPrev] = useState(bill);
  if (bill !== prev) {
    setPrev(bill);
    setD(bill);
    setAmount(bill && bill.amount ? String(bill.amount) : "");
  }
  if (!d) return <Sheet open={false} onClose={onClose} title="">{null}</Sheet>;
  const isNew = !d.id;
  const value = Number(amount);
  const valid = d.name.trim() && value > 0;

  const save = () => {
    if (!valid) return;
    const clean: Bill = { ...d, name: d.name.trim(), amount: value, id: d.id || uid() };
    update((s) => ({
      ...s,
      bills: isNew ? [...s.bills, clean] : s.bills.map((b) => (b.id === clean.id ? clean : b)),
    }));
    onClose();
  };
  const del = () => {
    const before = state.bills;
    update((s) => ({ ...s, bills: s.bills.filter((b) => b.id !== d.id) }));
    showToast(`${d.name} removed`, () => update((s) => ({ ...s, bills: before })));
    onClose();
  };

  return (
    <Sheet
      open={Boolean(bill)}
      onClose={onClose}
      title={isNew ? "New bill" : "Edit bill"}
      footer={
        <>
          {!isNew ? (
            <button type="button" className="btn btn-danger" onClick={del} style={{ marginRight: "auto" }}>
              Delete
            </button>
          ) : null}
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="bill-form" className="btn btn-primary" disabled={!valid}>
            Save
          </button>
        </>
      }
    >
      <form id="bill-form" className="form-grid" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <label className="field">
          <span>Bill</span>
          <input className="input" value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} placeholder="e.g. Rent" autoFocus />
        </label>
        <div className="form-row">
          <label className="field">
            <span>Amount ({state.settings.currency})</span>
            <input
              className="input tnum"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))}
              placeholder="0"
            />
          </label>
          <label className="field">
            <span>Due on day</span>
            <select className="select" value={d.dueDay} onChange={(e) => setD({ ...d, dueDay: Number(e.target.value) })}>
              {Array.from({ length: 31 }, (_, i) => (
                <option key={i + 1} value={i + 1}>
                  {i + 1}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="field">
          <span>Category</span>
          <select className="select" value={d.category} onChange={(e) => setD({ ...d, category: e.target.value })}>
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
      </form>
    </Sheet>
  );
}
