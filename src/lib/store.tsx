"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { initialState } from "./defaults";
import { addDays, dayKey, runsOn } from "./date";
import { SYNC_KEYS, type SyncEntry, type SyncKey } from "./sync-keys";
import type { CareItem, PlannerState, RoutineItem, Slot, Task, Workout } from "./types";

const STORAGE_KEY = "petal-planner:v1";
const META_KEY = "petal-planner:meta";

type Updater = (s: PlannerState) => PlannerState;

interface Toast {
  id: number;
  message: string;
  undo?: () => void;
}

export type AuthStatus = "checking" | "signedIn" | "signedOut";
export type SyncStatus = "idle" | "syncing" | "saved" | "offline" | "error";

interface Account {
  id: string;
  username: string;
}

interface Meta {
  user?: Account;
  /** When each section last changed on this device. */
  stamps: Partial<Record<SyncKey, number>>;
  /** Sections changed here and not yet saved to the account. */
  dirty: SyncKey[];
}

interface Store {
  ready: boolean;
  state: PlannerState;
  today: string;
  update: (fn: Updater) => void;
  toggleDone: (id: string, day: string) => void;
  toast: Toast | null;
  showToast: (message: string, undo?: () => void) => void;
  dismissToast: () => void;
  auth: AuthStatus;
  account: Account | null;
  sync: SyncStatus;
  signIn: (mode: "signin" | "signup", username: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  syncNow: () => void;
}

const Ctx = createContext<Store | null>(null);

function withDefaults(parsed: Partial<PlannerState>): PlannerState {
  const base = initialState(Date.now());
  return {
    ...base,
    ...parsed,
    version: 1,
    settings: { ...base.settings, ...(parsed.settings ?? {}) },
  } as PlannerState;
}

function loadState(): PlannerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialState(Date.now());
    return withDefaults(JSON.parse(raw) as Partial<PlannerState>);
  } catch {
    return initialState(Date.now());
  }
}

function loadMeta(): Meta {
  try {
    const raw = localStorage.getItem(META_KEY);
    if (raw) {
      const m = JSON.parse(raw) as Meta;
      return { user: m.user, stamps: m.stamps ?? {}, dirty: m.dirty ?? [] };
    }
  } catch {
    /* fall through */
  }
  return { stamps: {}, dirty: [] };
}

function saveMeta(m: Meta) {
  try {
    localStorage.setItem(META_KEY, JSON.stringify(m));
  } catch {
    /* storage blocked */
  }
}

export function isPlannerState(x: unknown): x is PlannerState {
  if (!x || typeof x !== "object") return false;
  const s = x as Record<string, unknown>;
  return (
    s.version === 1 &&
    typeof s.settings === "object" &&
    Array.isArray(s.routine) &&
    Array.isArray(s.care) &&
    Array.isArray(s.groceries) &&
    Array.isArray(s.txns) &&
    Array.isArray(s.notes)
  );
}

export function PlannerProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PlannerState>(() => initialState());
  const [ready, setReady] = useState(false);
  const [today, setToday] = useState("");
  const [toast, setToast] = useState<Toast | null>(null);
  const [auth, setAuth] = useState<AuthStatus>("checking");
  const [account, setAccount] = useState<Account | null>(null);
  const [sync, setSync] = useState<SyncStatus>("idle");
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const meta = useRef<Meta>({ stamps: {}, dirty: [] });
  const stateRef = useRef(state);
  const prevRef = useRef<PlannerState | null>(null);
  /** Section values that came from the account, so applying them isn't counted as a local change. */
  const remote = useRef<Partial<Record<SyncKey, unknown>>>({});
  const pushTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlight = useRef(false);
  const lastPull = useRef(0);
  const authRef = useRef<AuthStatus>("checking");

  stateRef.current = state;
  authRef.current = auth;

  /* ---------- Talking to the account ---------- */

  const push = useCallback(async () => {
    if (authRef.current !== "signedIn" || inFlight.current) return;
    const m = meta.current;
    if (!m.dirty.length) return;
    const sending = [...m.dirty];
    const changes: Record<string, SyncEntry> = {};
    for (const k of sending) {
      changes[k] = { value: stateRef.current[k], updatedAt: m.stamps[k] ?? Date.now() };
    }
    const sentStamps = Object.fromEntries(sending.map((k) => [k, m.stamps[k]]));
    inFlight.current = true;
    setSync("syncing");
    try {
      const res = await fetch("/api/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ changes }),
      });
      if (res.status === 401) {
        setAuth("signedOut");
        setSync("idle");
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      // Only clear what didn't change again while we were sending.
      m.dirty = m.dirty.filter((k) => m.stamps[k] !== sentStamps[k]);
      saveMeta(m);
      setSync(m.dirty.length ? "syncing" : "saved");
    } catch {
      setSync(navigator.onLine ? "error" : "offline");
    } finally {
      inFlight.current = false;
      if (meta.current.dirty.length) schedulePush(2000);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const schedulePush = useCallback(
    (delay = 800) => {
      if (pushTimer.current) clearTimeout(pushTimer.current);
      pushTimer.current = setTimeout(() => void push(), delay);
    },
    [push],
  );

  /** Fetch the account's copy and merge it, section by section, newest wins. */
  const pull = useCallback(async () => {
    lastPull.current = Date.now();
    setSync((s) => (s === "saved" || s === "idle" ? "syncing" : s));
    try {
      const res = await fetch("/api/sync", { cache: "no-store" });
      if (res.status === 401) {
        setAuth("signedOut");
        setSync("idle");
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      const body = (await res.json()) as { user: Account; data: Record<string, SyncEntry> };
      const m = meta.current;

      // A different account than the one this device last held: start clean.
      let changed = false;
      if (m.user && m.user.id !== body.user.id) {
        m.stamps = {};
        m.dirty = [];
        stateRef.current = initialState(Date.now());
        changed = true;
      }
      m.user = body.user;

      const next: PlannerState = { ...stateRef.current };
      for (const key of SYNC_KEYS) {
        const entry = body.data[key];
        const local = m.stamps[key] ?? 0;
        if (entry && entry.updatedAt > local) {
          const value =
            key === "settings"
              ? { ...initialState().settings, ...(entry.value as object) }
              : entry.value;
          (next as unknown as Record<string, unknown>)[key] = value;
          remote.current[key] = value;
          m.stamps[key] = entry.updatedAt;
          m.dirty = m.dirty.filter((k) => k !== key);
          changed = true;
        } else if (!entry || local > entry.updatedAt) {
          // This device has something newer, or the account has never seen this section.
          if (!m.stamps[key]) m.stamps[key] = Date.now();
          if (!m.dirty.includes(key)) m.dirty.push(key);
        }
      }
      saveMeta(m);
      setAccount(body.user);
      setAuth("signedIn");
      if (changed) setState(next);
      if (m.dirty.length) schedulePush(300);
      else setSync("saved");
    } catch {
      setSync(navigator.onLine ? "error" : "offline");
      // Still allow use from the device's own copy.
      if (authRef.current === "checking") setAuth(meta.current.user ? "signedIn" : "signedOut");
    }
  }, [schedulePush]);

  /* ---------- Start up ---------- */

  useEffect(() => {
    const m = loadMeta();
    meta.current = m;
    const s = loadState();
    prevRef.current = s;
    setState(s);
    setToday(dayKey());
    if (m.user) {
      // Open straight into the planner; the account check runs in the background.
      setAccount(m.user);
      setAuth("signedIn");
    }
    setReady(true);
    void pull();
  }, [pull]);

  // Save to the device after each change, and mark changed sections for the account.
  useEffect(() => {
    if (!ready) return;
    const prev = prevRef.current;
    prevRef.current = state;
    if (prev && prev !== state) {
      const m = meta.current;
      let marked = false;
      for (const key of SYNC_KEYS) {
        if (prev[key] === state[key]) continue;
        if (remote.current[key] === state[key]) continue; // came from the account
        m.stamps[key] = Date.now();
        if (!m.dirty.includes(key)) m.dirty.push(key);
        marked = true;
      }
      if (marked) {
        saveMeta(m);
        if (authRef.current === "signedIn") schedulePush();
      }
    }
    const t = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        /* storage full or blocked: the session still works */
      }
    }, 150);
    return () => clearTimeout(t);
  }, [state, ready, schedulePush]);

  // Refresh when the app comes back to the front or the connection returns.
  useEffect(() => {
    const refresh = () => {
      setToday(dayKey());
      if (authRef.current !== "signedOut" && Date.now() - lastPull.current > 10_000) void pull();
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
      else if (meta.current.dirty.length) void push(); // save before the phone puts us to sleep
    };
    const onOnline = () => {
      void pull();
    };
    const i = setInterval(() => setToday(dayKey()), 60_000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onOnline);
    return () => {
      clearInterval(i);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onOnline);
    };
  }, [pull, push]);

  // Other tabs on the same device stay in step.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        const s = loadState();
        meta.current = loadMeta();
        SYNC_KEYS.forEach((k) => (remote.current[k] = s[k]));
        setState(s);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Theme
  useEffect(() => {
    const root = document.documentElement;
    const theme = state.settings.theme;
    if (theme === "system") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", theme);
  }, [state.settings.theme]);

  /* ---------- Account actions ---------- */

  const signIn = useCallback(
    async (mode: "signin" | "signup", username: string, password: string): Promise<string | null> => {
      try {
        const res = await fetch(`/api/auth/${mode}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username, password }),
        });
        const body = (await res.json().catch(() => ({}))) as { error?: string; user?: Account };
        if (!res.ok || !body.user) return body.error ?? "Something went wrong. Please try again.";
        const m = meta.current;
        if (m.user && m.user.id !== body.user.id) {
          // Someone else's planner was on this device: don't mix it into this account.
          m.stamps = {};
          m.dirty = [];
          const fresh = initialState(Date.now());
          prevRef.current = fresh;
          stateRef.current = fresh;
          setState(fresh);
        }
        m.user = body.user;
        saveMeta(m);
        setAccount(body.user);
        setAuth("signedIn");
        await pull();
        return null;
      } catch {
        return "Can't reach the server. Check your connection and try again.";
      }
    },
    [pull],
  );

  const signOut = useCallback(async () => {
    if (meta.current.dirty.length) await push();
    try {
      await fetch("/api/auth/signout", { method: "POST" });
    } catch {
      /* the cookie is cleared server-side when reachable; local data is cleared regardless */
    }
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(META_KEY);
    } catch {
      /* ignore */
    }
    meta.current = { stamps: {}, dirty: [] };
    remote.current = {};
    const fresh = initialState(Date.now());
    prevRef.current = fresh;
    setState(fresh);
    setAccount(null);
    setAuth("signedOut");
    setSync("idle");
  }, [push]);

  const syncNow = useCallback(() => void pull(), [pull]);

  /* ---------- Everyday helpers ---------- */

  const update = useCallback((fn: Updater) => setState((s) => fn(s)), []);

  const toggleDone = useCallback((id: string, day: string) => {
    setState((s) => {
      const list = s.done[day] ?? [];
      const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
      return { ...s, done: { ...s.done, [day]: next } };
    });
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(null);
  }, []);

  const showToast = useCallback((message: string, undo?: () => void) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), message, undo });
    toastTimer.current = setTimeout(() => setToast(null), 5000);
  }, []);

  const value = useMemo(
    () => ({
      ready,
      state,
      today,
      update,
      toggleDone,
      toast,
      showToast,
      dismissToast,
      auth,
      account,
      sync,
      signIn,
      signOut,
      syncNow,
    }),
    [ready, state, today, update, toggleDone, toast, showToast, dismissToast, auth, account, sync, signIn, signOut, syncNow],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePlanner(): Store {
  const v = useContext(Ctx);
  if (!v) throw new Error("usePlanner must be used inside PlannerProvider");
  return v;
}

/* ---------- Petals: the day's six groups ---------- */

export type PetalId = Slot | "care" | "work" | "move";
export type ItemKind = "routine" | "care" | "task" | "workout";

export interface DayItem {
  id: string;
  title: string;
  sub?: string;
  time?: string;
  done: boolean;
  kind: ItemKind;
}

export interface PetalGroup {
  id: PetalId;
  label: string;
  href: string;
  items: DayItem[];
  done: number;
  total: number;
}

export const PETAL_META: Record<PetalId, { label: string; href: string }> = {
  morning: { label: "Morning", href: "/routine#morning" },
  afternoon: { label: "Afternoon", href: "/routine#afternoon" },
  evening: { label: "Evening", href: "/routine#evening" },
  care: { label: "Care", href: "/care" },
  work: { label: "Work", href: "/work" },
  move: { label: "Move", href: "/fitness" },
};

export function sortRoutine(a: RoutineItem, b: RoutineItem): number {
  return (a.time ?? "99").localeCompare(b.time ?? "99");
}

export function routineFor(state: PlannerState, day: string, slot: Slot): RoutineItem[] {
  return state.routine.filter((r) => r.slot === slot && runsOn(r.days, day)).sort(sortRoutine);
}

export function careFor(state: PlannerState, day: string, area: CareItem["area"]): CareItem[] {
  const order = { am: 0, pm: 1, weekly: 2 } as const;
  return state.care
    .filter((c) => c.area === area && runsOn(c.days, day))
    .sort((a, b) => order[a.when] - order[b.when]);
}

const PRIORITY_ORDER = { high: 0, medium: 1, low: 2, none: 3 } as const;

export function tasksFor(state: PlannerState, day: string): Task[] {
  return state.tasks
    .filter((t) => t.date === day)
    .sort(
      (a, b) =>
        Number(a.done) - Number(b.done) ||
        PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] ||
        (a.time ?? "99").localeCompare(b.time ?? "99"),
    );
}

export function workoutsFor(state: PlannerState, day: string): Workout[] {
  return state.workouts
    .filter((w) => w.date === day)
    .sort((a, b) => (a.time ?? "99").localeCompare(b.time ?? "99"));
}

const WHEN_LABEL = { am: "Morning", pm: "Night", weekly: "Treatment" } as const;

export function petalsFor(state: PlannerState, day: string): PetalGroup[] {
  const ticked = new Set(state.done[day] ?? []);
  const make = (id: PetalId, items: DayItem[]): PetalGroup => ({
    id,
    ...PETAL_META[id],
    items,
    done: items.filter((i) => i.done).length,
    total: items.length,
  });
  const routine = (slot: Slot) =>
    routineFor(state, day, slot).map<DayItem>((r) => ({
      id: r.id,
      title: r.title,
      time: r.time,
      sub: r.time,
      done: ticked.has(r.id),
      kind: "routine",
    }));
  const care = [...careFor(state, day, "skin"), ...careFor(state, day, "hair")].map<DayItem>((c) => ({
    id: c.id,
    title: c.title,
    sub: `${c.area === "skin" ? "Skin" : "Hair"} · ${WHEN_LABEL[c.when]}${c.product ? ` · ${c.product}` : ""}`,
    done: ticked.has(c.id),
    kind: "care",
  }));
  const work = tasksFor(state, day).map<DayItem>((t) => ({
    id: t.id,
    title: t.title,
    time: t.time,
    sub: [t.time, t.priority !== "none" ? `${t.priority[0].toUpperCase()}${t.priority.slice(1)} priority` : ""]
      .filter(Boolean)
      .join(" · ") || undefined,
    done: t.done,
    kind: "task",
  }));
  const move = workoutsFor(state, day).map<DayItem>((w) => ({
    id: w.id,
    title: w.activity,
    time: w.time,
    sub: [w.time, `${w.minutes} min`].filter(Boolean).join(" · "),
    done: w.done,
    kind: "workout",
  }));
  return [
    make("morning", routine("morning")),
    make("afternoon", routine("afternoon")),
    make("evening", routine("evening")),
    make("care", care),
    make("work", work),
    make("move", move),
  ];
}

export function dayProgress(state: PlannerState, day: string): { done: number; total: number } {
  return petalsFor(state, day).reduce(
    (acc, g) => ({ done: acc.done + g.done, total: acc.total + g.total }),
    { done: 0, total: 0 },
  );
}

/** Tick or untick anything that appears in a day's list. */
export function toggleItem(s: PlannerState, item: Pick<DayItem, "id" | "kind">, day: string): PlannerState {
  if (item.kind === "task")
    return { ...s, tasks: s.tasks.map((t) => (t.id === item.id ? { ...t, done: !t.done } : t)) };
  if (item.kind === "workout")
    return { ...s, workouts: s.workouts.map((w) => (w.id === item.id ? { ...w, done: !w.done } : w)) };
  const list = s.done[day] ?? [];
  const next = list.includes(item.id) ? list.filter((x) => x !== item.id) : [...list, item.id];
  return { ...s, done: { ...s.done, [day]: next } };
}

/** Days in a row (ending today, or yesterday if today isn't ticked yet) a daily id was ticked. */
export function streak(state: PlannerState, id: string, today: string, days: number[] = []): number {
  let n = 0;
  let d = today;
  if (!(state.done[d] ?? []).includes(id)) d = addDays(d, -1);
  for (let i = 0; i < 366; i++) {
    if (!runsOn(days, d)) {
      d = addDays(d, -1);
      continue;
    }
    if (!(state.done[d] ?? []).includes(id)) break;
    n++;
    d = addDays(d, -1);
  }
  return n;
}

/* ---------- Money ---------- */

export function formatMoney(amount: number, currency: string, opts: { sign?: boolean } = {}): string {
  const abs = Math.abs(amount);
  const fmt = new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-GB", {
    style: "currency",
    currency,
    maximumFractionDigits: abs % 1 === 0 ? 0 : 2,
    minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
  }).format(abs);
  if (opts.sign) return (amount < 0 ? "− " : "+ ") + fmt;
  return amount < 0 ? `− ${fmt}` : fmt;
}
