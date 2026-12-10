"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Copy, Plus, Share2, Trash2, X } from "lucide-react";
import { CheckRow, Hint, PageHead, Segmented } from "@/components/ui";
import { addDays, fromKey, WEEKDAY_SHORT } from "@/lib/date";
import { usePlanner } from "@/lib/store";
import { AISLES, uid } from "@/lib/defaults";
import type { DayMeals, GroceryItem, MealSlot } from "@/lib/types";

export default function GroceriesPage() {
  const { state, update, showToast } = usePlanner();
  const [name, setName] = useState("");
  const [qty, setQty] = useState("");
  const [aisle, setAisle] = useState(AISLES[0]);
  const [tab, setTab] = useState<"list" | "meals">("list");

  useEffect(() => {
    if (window.location.hash === "#meals") setTab("meals");
  }, []);

  const open = state.groceries.filter((g) => !g.done);
  const basket = state.groceries.filter((g) => g.done);
  const onList = new Set(open.map((g) => g.name.toLowerCase()));
  const buyAgain = state.staples.filter((s) => !onList.has(s.toLowerCase())).slice(0, 14);

  const add = (n: string, q?: string, a?: string) => {
    const clean = n.trim();
    if (!clean) return;
    // Use the aisle this item had last time, if we know it.
    const known = state.groceries.find((g) => g.name.toLowerCase() === clean.toLowerCase());
    update((s) => ({
      ...s,
      groceries: [
        ...s.groceries.filter((g) => !(g.done && g.name.toLowerCase() === clean.toLowerCase())),
        {
          id: uid(),
          name: clean,
          qty: q?.trim() || undefined,
          aisle: a ?? known?.aisle ?? "Other",
          done: false,
          addedAt: Date.now(),
        },
      ],
    }));
  };

  const toggle = (g: GroceryItem) =>
    update((s) => ({
      ...s,
      groceries: s.groceries.map((x) => (x.id === g.id ? { ...x, done: !x.done } : x)),
    }));

  const remove = (g: GroceryItem) => {
    const before = state.groceries;
    update((s) => ({ ...s, groceries: s.groceries.filter((x) => x.id !== g.id) }));
    showToast(`Removed ${g.name}`, () => update((s) => ({ ...s, groceries: before })));
  };

  const clearBasket = () => {
    const before = { groceries: state.groceries, staples: state.staples };
    update((s) => {
      const names = s.groceries.filter((g) => g.done).map((g) => g.name);
      const staples = [...names, ...s.staples.filter((x) => !names.some((n) => n.toLowerCase() === x.toLowerCase()))];
      return { ...s, groceries: s.groceries.filter((g) => !g.done), staples: staples.slice(0, 40) };
    });
    showToast(`Cleared ${basket.length} from the basket`, () => update((s) => ({ ...s, ...before })));
  };

  const share = async () => {
    const text =
      "Groceries\n" +
      AISLES.map((a) => {
        const items = open.filter((g) => g.aisle === a);
        if (!items.length) return "";
        return `\n${a}\n` + items.map((g) => `• ${g.name}${g.qty ? ` (${g.qty})` : ""}`).join("\n");
      }).join("");
    try {
      if (navigator.share) await navigator.share({ title: "Groceries", text });
      else {
        await navigator.clipboard.writeText(text);
        showToast("List copied. Paste it anywhere.");
      }
    } catch {
      /* share cancelled */
    }
  };

  const aisles = AISLES.filter((a) => open.some((g) => g.aisle === a));

  return (
    <div className="column">
      <PageHead
        title={tab === "list" ? "Groceries" : "Meals"}
        sub={
          tab === "meals" ? (
            "Plan the week's meals, then shop for them."
          ) : open.length ? (
            <>
              <strong className="tnum">{open.length}</strong> to buy
              {basket.length ? <> · {basket.length} in the basket</> : null}
            </>
          ) : (
            "Your list is clear."
          )
        }
        actions={
          <>
            <Segmented
              label="View"
              value={tab}
              onChange={(t) => {
                setTab(t);
                history.replaceState(null, "", t === "meals" ? "#meals" : " ");
              }}
              options={[
                { value: "list", label: `List${open.length ? ` ${open.length}` : ""}` },
                { value: "meals", label: "Meals" },
              ]}
            />
            {tab === "list" && open.length ? (
              <button type="button" className="btn" onClick={share}>
                <Share2 size={17} /> Share
              </button>
            ) : null}
          </>
        }
      />

      {tab === "list" ? (
      <div className="grid">
        <div className="span-7 stack">
          <section className="panel rise rise-2" aria-labelledby="add-title">
            <h2 id="add-title" className="panel-title" style={{ marginBottom: 14 }}>
              Add to the list
            </h2>
            <form
              className="form-grid"
              onSubmit={(e) => {
                e.preventDefault();
                add(name, qty, aisle);
                setName("");
                setQty("");
              }}
            >
              <label className="field">
                <span>Item</span>
                <input
                  className="input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Avocados"
                  enterKeyHint="done"
                />
              </label>
              <div className="form-row">
                <label className="field">
                  <span>How much (optional)</span>
                  <input
                    className="input"
                    value={qty}
                    onChange={(e) => setQty(e.target.value)}
                    placeholder="2, 500 g, 1 pack"
                  />
                </label>
                <label className="field">
                  <span>Aisle</span>
                  <select className="select" value={aisle} onChange={(e) => setAisle(e.target.value)}>
                    {AISLES.map((a) => (
                      <option key={a}>{a}</option>
                    ))}
                  </select>
                </label>
              </div>
              <div>
                <button type="submit" className="btn btn-primary" disabled={!name.trim()}>
                  <Plus size={18} /> Add
                </button>
              </div>
            </form>
          </section>

          <section className="panel rise rise-3" aria-labelledby="list-title">
            <div className="panel-head">
              <h2 id="list-title" className="panel-title">
                To buy <span className="count tnum">{open.length}</span>
              </h2>
            </div>
            {aisles.map((a) => (
              <div key={a}>
                <h3 className="group-label">{a}</h3>
                <ul className="rows">
                  {open
                    .filter((g) => g.aisle === a)
                    .map((g) => (
                      <GroceryRow key={g.id} g={g} onToggle={() => toggle(g)} onRemove={() => remove(g)} />
                    ))}
                </ul>
              </div>
            ))}
            {open.length === 0 ? (
              <div className="empty">
                <strong>Nothing to buy</strong>
                Add an item above, or tap one of your usual buys.
              </div>
            ) : null}
          </section>
        </div>

        <div className="span-5 stack rise rise-4">
          <section className="panel" aria-labelledby="again-title">
            <div className="panel-head">
              <h2 id="again-title" className="panel-title">
                Buy again
              </h2>
            </div>
            {buyAgain.length ? (
              <div className="chips">
                {buyAgain.map((s) => (
                  <button key={s} type="button" className="chip" onClick={() => add(s)}>
                    <Plus size={14} aria-hidden="true" /> {s}
                  </button>
                ))}
              </div>
            ) : (
              <p className="small muted">Items you clear from the basket appear here for next time.</p>
            )}
          </section>

          <section className="panel" aria-labelledby="basket-title">
            <div className="panel-head">
              <h2 id="basket-title" className="panel-title">
                In the basket <span className="count tnum">{basket.length}</span>
              </h2>
              {basket.length ? (
                <button type="button" className="btn btn-sm" onClick={clearBasket}>
                  Clear basket
                </button>
              ) : null}
            </div>
            {basket.length ? (
              <ul className="rows">
                {basket.map((g) => (
                  <GroceryRow key={g.id} g={g} onToggle={() => toggle(g)} onRemove={() => remove(g)} />
                ))}
              </ul>
            ) : (
              <p className="small muted">Tick items as you shop and they gather here.</p>
            )}
          </section>
        </div>
      </div>
      ) : (
        <Meals />
      )}

      <Hint>
        {tab === "list"
          ? "Tap a circle as you put something in the basket. Clear the basket when you're home, and tap Buy again next time."
          : "Type straight into a meal. It saves by itself. Copy last week to repeat meals you liked."}
      </Hint>
    </div>
  );
}

const MEAL_SLOTS: { id: MealSlot; label: string }[] = [
  { id: "breakfast", label: "Breakfast" },
  { id: "lunch", label: "Lunch" },
  { id: "dinner", label: "Dinner" },
];

function Meals() {
  const { state, today, update, showToast } = usePlanner();
  const monday = (d: string) => addDays(d, -((fromKey(d).getDay() + 6) % 7));
  const [start, setStart] = useState(monday(today));
  const [picked, setPicked] = useState(today);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const day = days.includes(picked) ? picked : days[0];

  const setMeal = (d: string, slot: MealSlot, value: string) =>
    update((s) => ({ ...s, meals: { ...s.meals, [d]: { ...(s.meals[d] ?? {}), [slot]: value } } }));

  const copyLastWeek = () => {
    const before = state.meals;
    const next: Record<string, DayMeals> = { ...state.meals };
    let n = 0;
    days.forEach((d) => {
      const prev = state.meals[addDays(d, -7)];
      if (prev && Object.values(prev).some(Boolean)) {
        next[d] = { ...prev };
        n++;
      }
    });
    if (!n) {
      showToast("No meals last week to copy");
      return;
    }
    update((s) => ({ ...s, meals: next }));
    showToast(`Copied ${n} days of meals`, () => update((s) => ({ ...s, meals: before })));
  };

  const planned = days.reduce(
    (a, d) => a + MEAL_SLOTS.filter((m) => (state.meals[d]?.[m.id] ?? "").trim()).length,
    0,
  );

  const label = `${fromKey(days[0]).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} – ${fromKey(days[6]).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`;

  return (
    <section id="meals" className="panel rise rise-2" aria-labelledby="meals-title">
      <div className="panel-head" style={{ flexWrap: "wrap" }}>
        <h2 id="meals-title" className="panel-title">
          Meals this week <span className="count tnum">{planned} of 21</span>
        </h2>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <div className="day-nav" role="group" aria-label="Choose week">
            <button type="button" className="icon-btn" onClick={() => setStart(addDays(start, -7))} aria-label="Previous week">
              <ChevronLeft size={18} />
            </button>
            <button type="button" className="day-nav-label" onClick={() => setStart(monday(today))}>
              {label}
            </button>
            <button type="button" className="icon-btn" onClick={() => setStart(addDays(start, 7))} aria-label="Next week">
              <ChevronRight size={18} />
            </button>
          </div>
          <button type="button" className="btn btn-sm" onClick={copyLastWeek}>
            <Copy size={15} /> Copy last week
          </button>
        </div>
      </div>

      {/* Phone: pick a day, plan its three meals */}
      <div className="meals-phone">
        <div className="care-week" role="group" aria-label="Day">
          {days.map((d) => {
            const count = MEAL_SLOTS.filter((m) => (state.meals[d]?.[m.id] ?? "").trim()).length;
            return (
              <button
                key={d}
                type="button"
                className={`care-day${d === today ? " is-today" : ""}`}
                aria-pressed={d === day}
                onClick={() => setPicked(d)}
                style={{ minHeight: 70 }}
              >
                <span className="care-day-name">{WEEKDAY_SHORT[fromKey(d).getDay()]}</span>
                <span className="care-day-num tnum">{fromKey(d).getDate()}</span>
                <span className="care-day-label tnum">{count}/3</span>
              </button>
            );
          })}
        </div>
        <div className="form-grid" style={{ marginTop: 14 }}>
          {MEAL_SLOTS.map((m) => (
            <label key={m.id} className="field">
              <span>{m.label}</span>
              <input
                className="input"
                value={state.meals[day]?.[m.id] ?? ""}
                placeholder="Tap to plan"
                onChange={(e) => setMeal(day, m.id, e.target.value)}
              />
            </label>
          ))}
        </div>
      </div>

      {/* Desktop: the whole week at once */}
      <div className="meal-week meals-desk">
        {days.map((d) => (
          <div key={d} className={`meal-day${d === today ? " is-today" : ""}`}>
            <div className="meal-day-name">
              <span>{WEEKDAY_SHORT[fromKey(d).getDay()]}</span>
              <span className="muted tnum">{fromKey(d).getDate()}</span>
            </div>
            {MEAL_SLOTS.map((m) => (
              <div key={m.id} className="meal-slot">
                <label htmlFor={`meal-${d}-${m.id}`}>{m.label}</label>
                <input
                  id={`meal-${d}-${m.id}`}
                  className="meal-input"
                  value={state.meals[d]?.[m.id] ?? ""}
                  placeholder="Plan"
                  onChange={(e) => setMeal(d, m.id, e.target.value)}
                />
              </div>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

function GroceryRow({
  g,
  onToggle,
  onRemove,
}: {
  g: GroceryItem;
  onToggle: () => void;
  onRemove: () => void;
}) {
  return (
    <CheckRow
      done={g.done}
      onToggle={onToggle}
      title={g.name}
      sub={g.qty}
      tint="var(--afternoon)"
      trailing={
        <button type="button" className="icon-btn danger" onClick={onRemove} aria-label={`Remove ${g.name}`}>
          {g.done ? <X size={17} /> : <Trash2 size={17} />}
        </button>
      }
    />
  );
}
