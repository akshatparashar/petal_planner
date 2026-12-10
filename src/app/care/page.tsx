"use client";

import { useState } from "react";
import { Pencil, Plus, ShoppingBasket, Trash2 } from "lucide-react";
import { CheckRow, DayNav, DaysPicker, Hint, PageHead, Segmented, Sheet } from "@/components/ui";
import { PetalMark } from "@/components/Petal";
import { careFor, usePlanner } from "@/lib/store";
import { addDays, describeDays, formatLong, fromKey, WEEKDAY_SHORT } from "@/lib/date";
import { uid } from "@/lib/defaults";
import type { CareArea, CareItem, CareWhen, Product, ProductStatus } from "@/lib/types";

const AREAS: { id: CareArea; label: string }[] = [
  { id: "skin", label: "Skin" },
  { id: "hair", label: "Hair" },
];

const WHEN: { id: CareWhen; label: string }[] = [
  { id: "am", label: "Morning" },
  { id: "pm", label: "Night" },
  { id: "weekly", label: "Weekly" },
];

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function CarePage() {
  const { state, today, toggleDone, update, showToast } = usePlanner();
  const [day, setDay] = useState(today);
  const [editing, setEditing] = useState(false);
  const [tab, setTab] = useState<"routine" | "products">("routine");
  const [form, setForm] = useState<CareItem | null>(null);
  const doneSet = new Set(state.done[day] ?? []);
  const dayLabel = state.careDayLabels[fromKey(day).getDay()];

  const blank = (area: CareArea, when: CareWhen = "am"): CareItem => ({
    id: "",
    title: "",
    area,
    when,
    days: when === "weekly" ? [0] : [],
    product: "",
  });

  const remove = (item: CareItem) => {
    const before = state.care;
    update((s) => ({ ...s, care: s.care.filter((c) => c.id !== item.id) }));
    showToast(`Removed “${item.title}”`, () => update((s) => ({ ...s, care: before })));
  };

  return (
    <div className="column">
      <PageHead
        title="Skin & hair"
        sub={
          tab === "products"
            ? "Everything on your shelf, and what to buy next."
            : editing
              ? "Shape your morning, night and weekly care."
              : `${formatLong(day)}${dayLabel ? ` · ${dayLabel}` : ""}`
        }
        actions={
          <>
            <Segmented
              label="View"
              value={tab}
              onChange={(t) => {
                setTab(t);
                setEditing(false);
              }}
              options={[
                { value: "routine", label: "Routine" },
                { value: "products", label: "Products" },
              ]}
            />
            {tab === "routine" && !editing ? <DayNav day={day} onChange={setDay} /> : null}
            {tab === "routine" && editing ? (
              <button type="button" className="btn" onClick={() => setForm(blank("skin"))}>
                <Plus size={18} /> Add step
              </button>
            ) : null}
            {tab === "routine" ? (
              <button
                type="button"
                className={`btn ${editing ? "btn-primary" : ""}`}
                onClick={() => setEditing((e) => !e)}
              >
                {editing ? "Done" : (<><Pencil size={16} /> Edit</>)}
              </button>
            ) : null}
          </>
        }
      />

      {tab === "products" ? (
        <Products />
      ) : (
        <>
          {!editing ? <WeekStrip day={day} onPick={setDay} /> : null}
          <div className="grid">
            {AREAS.map(({ id, label }, i) => {
              const items = editing ? state.care.filter((c) => c.area === id) : careFor(state, day, id);
              const done = items.filter((c) => doneSet.has(c.id)).length;
              return (
                <section
                  key={id}
                  id={id}
                  className={`panel span-6 rise rise-${i + 2}`}
                  style={{ background: `var(--${id}-tint)`, scrollMarginTop: 80 }}
                  aria-labelledby={`${id}-title`}
                >
                  <div className="panel-head">
                    <h2 id={`${id}-title`} className="panel-title">
                      {label}
                    </h2>
                    {!editing ? (
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span className="small muted tnum">
                          {done} of {items.length}
                        </span>
                        <PetalMark fraction={items.length ? done / items.length : 0} color="var(--care)" size={30} />
                      </div>
                    ) : null}
                  </div>

                  {WHEN.map((w) => {
                    const group = items.filter((c) => c.when === w.id);
                    if (!editing && group.length === 0) return null;
                    return (
                      <div key={w.id}>
                        <h3 className="group-label">
                          <span>{w.id === "weekly" && !editing ? "Treatments" : w.label}</span>
                          {editing ? (
                            <button
                              type="button"
                              className="btn btn-quiet btn-sm"
                              onClick={() => setForm(blank(id, w.id))}
                              aria-label={`Add ${w.label.toLowerCase()} ${label.toLowerCase()} step`}
                            >
                              <Plus size={15} /> Add
                            </button>
                          ) : null}
                        </h3>
                        <ul className="rows">
                          {group.map((c) =>
                            editing ? (
                              <li key={c.id} className="row">
                                <span className="row-main">
                                  <span className="row-title">{c.title}</span>
                                  <span className="row-sub">
                                    {[c.product, describeDays(c.days)].filter(Boolean).join(" · ")}
                                  </span>
                                </span>
                                <button
                                  type="button"
                                  className="icon-btn"
                                  aria-label={`Edit ${c.title}`}
                                  onClick={() => setForm(c)}
                                >
                                  <Pencil size={17} />
                                </button>
                                <button
                                  type="button"
                                  className="icon-btn danger"
                                  aria-label={`Remove ${c.title}`}
                                  onClick={() => remove(c)}
                                >
                                  <Trash2 size={17} />
                                </button>
                              </li>
                            ) : (
                              <CheckRow
                                key={c.id}
                                done={doneSet.has(c.id)}
                                onToggle={() => toggleDone(c.id, day)}
                                title={c.title}
                                sub={c.product || undefined}
                                tint={`var(--${id})`}
                              />
                            ),
                          )}
                        </ul>
                        {editing && group.length === 0 ? <div className="empty">No steps yet.</div> : null}
                      </div>
                    );
                  })}
                  {!editing && items.length === 0 ? (
                    <div className="empty">Nothing for your {label.toLowerCase()} today.</div>
                  ) : null}
                </section>
              );
            })}
          </div>
        </>
      )}

      <Hint>
        {tab === "products"
          ? "Tap a label to switch between Have, Running low and To buy. Send what you need to Groceries in one tap."
          : "Tap a circle to tick a step. Tap a day in the strip to see its care, and give each weekday a name like Wash day."}
      </Hint>

      <CareForm item={form} onClose={() => setForm(null)} />
    </div>
  );
}

function WeekStrip({ day, onPick }: { day: string; onPick: (d: string) => void }) {
  const { state, today, update } = usePlanner();
  const dow = (fromKey(day).getDay() + 6) % 7;
  const start = addDays(day, -dow);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const wd = fromKey(day).getDay();
  return (
    <section className="panel rise rise-2" aria-label="This week" style={{ marginBottom: "var(--gap)" }}>
      <div className="care-week">
        {days.map((d) => {
          const w = fromKey(d).getDay();
          const label = state.careDayLabels[w];
          return (
            <button
              key={d}
              type="button"
              className={`care-day${d === today ? " is-today" : ""}`}
              aria-pressed={d === day}
              onClick={() => onPick(d)}
            >
              <span className="care-day-name">{WEEKDAY_SHORT[w]}</span>
              <span className="care-day-num tnum">{fromKey(d).getDate()}</span>
              <span className="care-day-label">{label || "Rest"}</span>
            </button>
          );
        })}
      </div>
      <label className="field" style={{ marginTop: 14 }}>
        <span className="small muted">Name for every {DAY_NAMES[wd]}</span>
        <input
          className="input"
          value={state.careDayLabels[wd] ?? ""}
          placeholder="e.g. Wash day, Retinol night, Rest"
          maxLength={24}
          onChange={(e) =>
            update((s) => ({ ...s, careDayLabels: { ...s.careDayLabels, [wd]: e.target.value } }))
          }
        />
      </label>
    </section>
  );
}

const STATUS: { id: ProductStatus; label: string }[] = [
  { id: "have", label: "Have" },
  { id: "low", label: "Running low" },
  { id: "buy", label: "To buy" },
];

function Products() {
  const { state, update, showToast } = usePlanner();
  const [name, setName] = useState("");
  const [area, setArea] = useState<CareArea>("skin");
  const toBuy = state.products.filter((p) => p.status === "buy");

  const cycle = (p: Product) => {
    const i = STATUS.findIndex((x) => x.id === p.status);
    const next = STATUS[(i + 1) % STATUS.length].id;
    update((s) => ({ ...s, products: s.products.map((x) => (x.id === p.id ? { ...x, status: next } : x)) }));
  };

  const remove = (p: Product) => {
    const before = state.products;
    update((s) => ({ ...s, products: s.products.filter((x) => x.id !== p.id) }));
    showToast(`Removed ${p.name}`, () => update((s) => ({ ...s, products: before })));
  };

  const sendToGroceries = () => {
    const have = new Set(state.groceries.filter((g) => !g.done).map((g) => g.name.toLowerCase()));
    const add = toBuy.filter((p) => !have.has(p.name.toLowerCase()));
    update((s) => ({
      ...s,
      groceries: [
        ...s.groceries,
        ...add.map((p, i) => ({
          id: uid(),
          name: p.name,
          aisle: "Personal care",
          done: false,
          addedAt: Date.now() + i,
        })),
      ],
    }));
    showToast(add.length ? `${add.length} added to Groceries` : "Already on your grocery list");
  };

  return (
    <div className="grid">
      {AREAS.map(({ id, label }, i) => {
        const list = state.products.filter((p) => p.area === id);
        return (
          <section
            key={id}
            className={`panel span-6 rise rise-${i + 2}`}
            style={{ background: `var(--${id}-tint)` }}
            aria-labelledby={`prod-${id}`}
          >
            <div className="panel-head">
              <h2 id={`prod-${id}`} className="panel-title">
                {label} <span className="count tnum">{list.length}</span>
              </h2>
            </div>
            <ul className="rows">
              {list.map((p) => {
                const st = STATUS.find((x) => x.id === p.status)?.label;
                return (
                  <li key={p.id} className="row">
                    <span className="row-main">
                      <span className="row-title">{p.name}</span>
                    </span>
                    <button
                      type="button"
                      className={`tag tag-${p.status}`}
                      onClick={() => cycle(p)}
                      aria-label={`${p.name}: ${st}. Tap to change.`}
                    >
                      {st}
                    </button>
                    <button
                      type="button"
                      className="icon-btn danger"
                      aria-label={`Remove ${p.name}`}
                      onClick={() => remove(p)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </li>
                );
              })}
            </ul>
            {list.length === 0 ? <div className="empty">No {label.toLowerCase()} products yet.</div> : null}
          </section>
        );
      })}

      <section className="panel span-12 rise rise-4" aria-labelledby="prod-add">
        <h2 id="prod-add" className="panel-title" style={{ marginBottom: 14 }}>
          Add a product
        </h2>
        <form
          className="form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            const n = name.trim();
            if (!n) return;
            update((s) => ({ ...s, products: [...s.products, { id: uid(), name: n, area, status: "have" }] }));
            setName("");
          }}
        >
          <div className="form-row">
            <label className="field">
              <span>Product</span>
              <input
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Brand and name"
              />
            </label>
            <div className="field">
              <span className="label">For</span>
              <Segmented
                label="For"
                value={area}
                onChange={setArea}
                options={AREAS.map((a) => ({ value: a.id, label: a.label }))}
              />
            </div>
          </div>
          <div className="head-actions">
            <button type="submit" className="btn btn-primary" disabled={!name.trim()}>
              <Plus size={18} /> Add product
            </button>
            {toBuy.length ? (
              <button type="button" className="btn" onClick={sendToGroceries}>
                <ShoppingBasket size={17} /> Send {toBuy.length} to Groceries
              </button>
            ) : null}
          </div>
        </form>
      </section>
    </div>
  );
}

function CareForm({ item, onClose }: { item: CareItem | null; onClose: () => void }) {
  const { update } = usePlanner();
  const [draft, setDraft] = useState<CareItem | null>(item);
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
    const clean: CareItem = {
      ...draft,
      title,
      product: draft.product?.trim() || undefined,
      id: draft.id || uid(),
    };
    update((s) => ({
      ...s,
      care: isNew ? [...s.care, clean] : s.care.map((c) => (c.id === clean.id ? clean : c)),
    }));
    onClose();
  };

  return (
    <Sheet
      open={Boolean(item)}
      onClose={onClose}
      title={isNew ? "New care step" : "Edit care step"}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="care-form" className="btn btn-primary" disabled={!draft.title.trim()}>
            Save
          </button>
        </>
      }
    >
      <form
        id="care-form"
        className="form-grid"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <label className="field">
          <span>Step</span>
          <input
            className="input"
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            placeholder="e.g. Hydrating toner"
            autoFocus
            required
          />
        </label>
        <label className="field">
          <span>Product (optional)</span>
          <input
            className="input"
            value={draft.product ?? ""}
            onChange={(e) => setDraft({ ...draft, product: e.target.value })}
            placeholder="Brand and name"
          />
        </label>
        <div className="field">
          <span className="label">For</span>
          <Segmented
            label="For"
            value={draft.area}
            onChange={(area) => setDraft({ ...draft, area })}
            options={AREAS.map((a) => ({ value: a.id, label: a.label }))}
          />
        </div>
        <div className="field">
          <span className="label">When</span>
          <Segmented
            label="When"
            value={draft.when}
            onChange={(when) =>
              setDraft({
                ...draft,
                when,
                days: when === "weekly" && draft.days.length === 0 ? [0] : draft.days,
              })
            }
            options={WHEN.map((w) => ({ value: w.id, label: w.label }))}
          />
        </div>
        <div className="field">
          <span className="label">Which days</span>
          <DaysPicker value={draft.days} onChange={(days) => setDraft({ ...draft, days })} />
          <span className="hint">{describeDays(draft.days)}</span>
        </div>
      </form>
    </Sheet>
  );
}
