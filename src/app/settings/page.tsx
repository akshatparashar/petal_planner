"use client";

import { useRef, useState } from "react";
import { Download, LogOut, RefreshCw, Upload } from "lucide-react";
import { PageHead, Segmented, Sheet } from "@/components/ui";
import { isPlannerState, usePlanner } from "@/lib/store";
import { CURRENCIES, initialState } from "@/lib/defaults";
import { dayKey } from "@/lib/date";
import type { Theme } from "@/lib/types";

export default function SettingsPage() {
  const { state, update, showToast, account, sync, signOut, syncNow } = usePlanner();
  const [leaving, setLeaving] = useState(false);
  const s = state.settings;
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirm, setConfirm] = useState<null | "clear" | "fresh">(null);

  const set = (p: Partial<typeof s>) => update((st) => ({ ...st, settings: { ...st.settings, ...p } }));

  const backup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `petal-planner-${dayKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Backup saved to your downloads");
  };

  const restore = async (file: File) => {
    try {
      const data = JSON.parse(await file.text());
      if (!isPlannerState(data)) throw new Error("bad file");
      const before = state;
      update(() => ({ ...initialState(), ...data, settings: { ...initialState().settings, ...data.settings } }));
      showToast("Backup restored", () => update(() => before));
    } catch {
      showToast("That file isn't a Petal Planner backup.");
    }
  };

  const reset = (kind: "clear" | "fresh") => {
    const before = state;
    const fresh = initialState();
    update(() =>
      kind === "fresh"
        ? { ...fresh, settings: { ...state.settings } }
        : {
            ...fresh,
            routine: [],
            care: [],
            groceries: [],
            staples: [],
            notes: [],
            habits: [],
            supplements: [],
            bills: [],
            products: [],
            careDayLabels: {},
            settings: { ...state.settings },
          },
    );
    setConfirm(null);
    showToast(kind === "fresh" ? "Starter plan restored" : "Everything cleared", () => update(() => before));
  };

  return (
    <div className="column" style={{ maxWidth: 760 }}>
      <PageHead title="Settings" sub="Make Petal Planner yours." />

      <div className="stack">
        <section className="panel rise rise-2" aria-labelledby="acct-title">
          <h2 id="acct-title" className="panel-title" style={{ marginBottom: 6 }}>
            Account
          </h2>
          <p className="muted" style={{ marginBottom: 16 }}>
            Signed in as <strong style={{ color: "var(--text)" }}>{account?.username}</strong>.{" "}
            {sync === "offline"
              ? "You're offline. Changes are kept on this device and saved when you're back online."
              : sync === "error"
                ? "The last save didn't go through. It will try again on its own."
                : "Everything you do is saved to your account, so it's there on any phone or computer."}
          </p>
          <div className="head-actions">
            <button type="button" className="btn" onClick={syncNow}>
              <RefreshCw size={16} /> Sync now
            </button>
            <button type="button" className="btn btn-danger" onClick={() => setLeaving(true)}>
              <LogOut size={16} /> Sign out
            </button>
          </div>
        </section>

        <section className="panel rise rise-2" aria-labelledby="you-title">
          <h2 id="you-title" className="panel-title" style={{ marginBottom: 16 }}>
            You
          </h2>
          <div className="form-grid">
            <label className="field">
              <span>Your name</span>
              <input
                className="input"
                value={s.name}
                onChange={(e) => set({ name: e.target.value })}
                placeholder="Shown in your greeting"
                autoComplete="given-name"
              />
            </label>
            <div className="field">
              <span className="label">Appearance</span>
              <Segmented<Theme>
                label="Appearance"
                value={s.theme}
                onChange={(theme) => set({ theme })}
                options={[
                  { value: "system", label: "Match device" },
                  { value: "light", label: "Light" },
                  { value: "dark", label: "Dark" },
                ]}
              />
            </div>
          </div>
        </section>

        <section className="panel rise rise-3" aria-labelledby="goals-title">
          <h2 id="goals-title" className="panel-title" style={{ marginBottom: 16 }}>
            Daily goals
          </h2>
          <div className="form-row">
            <label className="field">
              <span>Glasses of water a day</span>
              <select
                className="select"
                value={s.waterGoal}
                onChange={(e) => set({ waterGoal: Number(e.target.value) })}
              >
                {[4, 5, 6, 7, 8, 9, 10, 12].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Workouts a week</span>
              <select
                className="select"
                value={s.workoutGoal}
                onChange={(e) => set({ workoutGoal: Number(e.target.value) })}
              >
                {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </section>

        <section className="panel rise rise-3" aria-labelledby="money-title">
          <h2 id="money-title" className="panel-title" style={{ marginBottom: 16 }}>
            Money
          </h2>
          <div className="form-row">
            <label className="field">
              <span>Currency</span>
              <select className="select" value={s.currency} onChange={(e) => set({ currency: e.target.value })}>
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Monthly budget</span>
              <input
                className="input tnum"
                inputMode="decimal"
                value={s.monthlyBudget || ""}
                placeholder="0"
                onChange={(e) => set({ monthlyBudget: Number(e.target.value.replace(/[^\d.]/g, "")) || 0 })}
              />
            </label>
          </div>
        </section>

        <section className="panel rise rise-4" aria-labelledby="data-title">
          <h2 id="data-title" className="panel-title" style={{ marginBottom: 6 }}>
            Your data
          </h2>
          <p className="muted" style={{ marginBottom: 16 }}>
            Your planner is saved to your account. You can also download a copy to keep, and restore it later.
          </p>
          <div className="head-actions">
            <button type="button" className="btn btn-primary" onClick={backup}>
              <Download size={17} /> Back up
            </button>
            <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
              <Upload size={17} /> Restore from backup
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) restore(f);
                e.target.value = "";
              }}
            />
          </div>
        </section>

        <section className="panel" aria-labelledby="reset-title">
          <h2 id="reset-title" className="panel-title" style={{ marginBottom: 6 }}>
            Start over
          </h2>
          <p className="muted" style={{ marginBottom: 16 }}>
            Your name, currency and budget are kept.
          </p>
          <div className="head-actions">
            <button type="button" className="btn" onClick={() => setConfirm("fresh")}>
              Restore starter plan
            </button>
            <button type="button" className="btn btn-danger" onClick={() => setConfirm("clear")}>
              Clear everything
            </button>
          </div>
        </section>

        <p className="small muted" style={{ textAlign: "center", marginTop: 8 }}>
          Petal Planner · Add it to your home screen from your browser’s Share or menu button.
        </p>
      </div>

      <Sheet
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title={confirm === "clear" ? "Clear everything?" : "Restore the starter plan?"}
        footer={
          <>
            <button type="button" className="btn" onClick={() => setConfirm(null)}>
              Keep my data
            </button>
            <button type="button" className="btn btn-danger" onClick={() => confirm && reset(confirm)}>
              {confirm === "clear" ? "Clear everything" : "Restore"}
            </button>
          </>
        }
      >
        <p className="muted">
          {confirm === "clear"
            ? "Your routine, care steps, groceries, money entries, notes and ticks will be removed from this device."
            : "Your routine, care steps, groceries, money entries, notes and ticks will be replaced with the starter plan."}{" "}
          You can undo this right after, or restore from a backup.
        </p>
      </Sheet>
      <Sheet
        open={leaving}
        onClose={() => setLeaving(false)}
        title="Sign out?"
        footer={
          <>
            <button type="button" className="btn" onClick={() => setLeaving(false)}>
              Stay signed in
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={async () => {
                setLeaving(false);
                await signOut();
              }}
            >
              Sign out
            </button>
          </>
        }
      >
        <p className="muted">
          Your planner stays safe in your account. Sign in again with your user ID and password to open it.
        </p>
      </Sheet>
    </div>
  );
}
