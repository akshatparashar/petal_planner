"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  Briefcase,
  Cloud,
  CloudOff,
  RefreshCw,
  CalendarDays,
  Droplet,
  Dumbbell,
  Flower2,
  LayoutGrid,
  NotebookPen,
  Settings2,
  ShoppingBasket,
  Sunrise,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { LogoMark } from "./Logo";
import { Sheet, ToastHost } from "./ui";
import { QuickAdd } from "./QuickAdd";
import { AuthScreen } from "./AuthScreen";
import { usePlanner } from "@/lib/store";
import { CURRENCIES } from "@/lib/defaults";

interface NavItem {
  href: string;
  label: string;
  Icon: LucideIcon;
  tone?: string;
}

const TONES: Record<string, string> = {
  "/": "accent",
  "/routine": "morning",
  "/care": "care",
  "/fitness": "move",
  "/work": "work",
  "/calendar": "evening",
  "/groceries": "afternoon",
  "/money": "afternoon",
  "/notes": "hair",
  "/settings": "neutral",
};

function NavIcon({ href, Icon, size = 18 }: { href: string; Icon: LucideIcon; size?: number }) {
  const tone = TONES[href] ?? "neutral";
  return (
    <span className={`nav-icon tone-${tone}`} aria-hidden="true">
      <Icon size={size} strokeWidth={1.9} />
    </span>
  );
}

function SyncBadge({ compact = false }: { compact?: boolean }) {
  const { sync, account, syncNow } = usePlanner();
  const label =
    sync === "syncing"
      ? "Saving…"
      : sync === "offline"
        ? "Offline · saved on this device"
        : sync === "error"
          ? "Couldn't save · tap to retry"
          : "Saved to your account";
  const Icon = sync === "syncing" ? RefreshCw : sync === "offline" || sync === "error" ? CloudOff : Cloud;
  return (
    <button
      type="button"
      className={`sync-badge sync-${sync}${compact ? " compact" : ""}`}
      onClick={syncNow}
      aria-label={`${label}${account ? `. Signed in as ${account.username}` : ""}`}
      title={label}
    >
      <Icon size={compact ? 18 : 15} className={sync === "syncing" ? "spin" : undefined} aria-hidden="true" />
      {compact ? null : <span>{label}</span>}
    </button>
  );
}

const GROUPS: { label?: string; items: NavItem[] }[] = [
  {
    items: [{ href: "/", label: "Today", Icon: Flower2 }],
  },
  {
    label: "Daily",
    items: [
      { href: "/routine", label: "Routine", Icon: Sunrise },
      { href: "/care", label: "Skin & hair", Icon: Droplet },
      { href: "/fitness", label: "Fitness", Icon: Dumbbell },
    ],
  },
  {
    label: "Plan",
    items: [
      { href: "/work", label: "Work", Icon: Briefcase },
      { href: "/calendar", label: "Calendar", Icon: CalendarDays },
    ],
  },
  {
    label: "Home",
    items: [
      { href: "/groceries", label: "Groceries", Icon: ShoppingBasket },
      { href: "/money", label: "Money", Icon: Wallet },
      { href: "/notes", label: "Notes", Icon: NotebookPen },
    ],
  },
];

const TABS: NavItem[] = [
  { href: "/", label: "Today", Icon: Flower2 },
  { href: "/work", label: "Work", Icon: Briefcase },
  { href: "/calendar", label: "Calendar", Icon: CalendarDays },
  { href: "/groceries", label: "Groceries", Icon: ShoppingBasket },
];

const MORE: NavItem[] = [
  { href: "/routine", label: "Routine", Icon: Sunrise },
  { href: "/care", label: "Skin & hair", Icon: Droplet },
  { href: "/fitness", label: "Fitness", Icon: Dumbbell },
  { href: "/money", label: "Money", Icon: Wallet },
  { href: "/notes", label: "Notes", Icon: NotebookPen },
  { href: "/settings", label: "Settings", Icon: Settings2 },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { ready, state, today, auth } = usePlanner();
  const [moreOpen, setMoreOpen] = useState(false);
  const toBuy = state.groceries.filter((g) => !g.done).length;
  const openTasks = state.tasks.filter((t) => t.date === today && !t.done).length;
  const moreActive = MORE.some((m) => isActive(pathname, m.href));

  if (!ready || auth === "checking") {
    return (
      <div className="auth" aria-busy="true">
        <div className="auth-loading">
          <LogoMark size={44} />
        </div>
      </div>
    );
  }

  if (auth === "signedOut") return <AuthScreen />;

  return (
    <div className="shell">
      <a href="#main" className="skip-link">
        Skip to content
      </a>

      <aside className="sidebar" aria-label="Main">
        <Link href="/" className="brand">
          <LogoMark />
          <span className="brand-name">Petal Planner</span>
        </Link>
        <nav className="nav nav-scroll">
          {GROUPS.map((g, gi) => (
            <div key={gi} className="nav">
              {g.label ? <p className="nav-group-label">{g.label}</p> : null}
              {g.items.map(({ href, label, Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className="nav-link"
                  aria-current={isActive(pathname, href) ? "page" : undefined}
                >
                  <NavIcon href={href} Icon={Icon} />
                  {label}
                  {href === "/groceries" && ready && toBuy > 0 ? (
                    <span className="count tnum" style={{ marginLeft: "auto" }} aria-label={`${toBuy} to buy`}>
                      {toBuy}
                    </span>
                  ) : null}
                  {href === "/work" && ready && openTasks > 0 ? (
                    <span className="count tnum" style={{ marginLeft: "auto" }} aria-label={`${openTasks} tasks today`}>
                      {openTasks}
                    </span>
                  ) : null}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-foot nav">
          <SyncBadge />
          <Link
            href="/settings"
            className="nav-link"
            aria-current={isActive(pathname, "/settings") ? "page" : undefined}
          >
            <NavIcon href="/settings" Icon={Settings2} />
            Settings
          </Link>
        </div>
      </aside>

      <header className="topbar">
        <Link href="/" className="brand">
          <LogoMark size={26} />
          <span className="brand-name">Petal Planner</span>
        </Link>
        <span style={{ display: "flex", alignItems: "center", gap: 2 }}>
        <SyncBadge compact />
        <Link
          href="/settings"
          className="icon-btn"
          aria-label="Settings"
          aria-current={isActive(pathname, "/settings") ? "page" : undefined}
        >
          <Settings2 size={20} strokeWidth={1.75} />
        </Link>
        </span>
      </header>

      <main id="main" className="main" tabIndex={-1}>
        {children}
      </main>

      <nav className="tabbar" aria-label="Main">
        {TABS.map(({ href, label, Icon }) => (
          <Link
            key={href}
            href={href}
            className="tab"
            aria-current={isActive(pathname, href) ? "page" : undefined}
          >
            <span className="tab-icon">
              <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
            </span>
            {label}
          </Link>
        ))}
        <button
          type="button"
          className="tab tab-btn"
          aria-current={moreActive ? "page" : undefined}
          aria-haspopup="dialog"
          onClick={() => setMoreOpen(true)}
        >
          <span className="tab-icon">
            <LayoutGrid size={20} strokeWidth={1.75} aria-hidden="true" />
          </span>
          More
        </button>
      </nav>

      <Sheet open={moreOpen} onClose={() => setMoreOpen(false)} title="All sections">
        <nav className="more-grid" aria-label="All sections">
          {MORE.map(({ href, label, Icon }) => (
            <Link
              key={href}
              href={href}
              className="more-item"
              aria-current={isActive(pathname, href) ? "page" : undefined}
              onClick={() => setMoreOpen(false)}
            >
              <NavIcon href={href} Icon={Icon} size={22} />
              {label}
            </Link>
          ))}
        </nav>
      </Sheet>

      <QuickAdd />
      <ToastHost />
      {!state.settings.onboarded ? <Welcome /> : null}
    </div>
  );
}

function Welcome() {
  const { state, update } = usePlanner();
  const [name, setName] = useState(state.settings.name);
  const [currency, setCurrency] = useState(state.settings.currency);
  const [budget, setBudget] = useState(String(state.settings.monthlyBudget));

  const finish = () =>
    update((s) => ({
      ...s,
      settings: {
        ...s.settings,
        name: name.trim(),
        currency,
        monthlyBudget: Math.max(0, Number(budget) || 0),
        onboarded: true,
      },
    }));

  return (
    <Sheet
      open
      onClose={finish}
      title="Welcome to Petal Planner"
      footer={
        <button type="button" className="btn btn-primary" onClick={finish}>
          Start my day
        </button>
      }
    >
      <form
        className="form-grid"
        onSubmit={(e) => {
          e.preventDefault();
          finish();
        }}
      >
        <p className="muted">
          A calm place for your routine, skin and hair, work, plans, workouts, groceries, money and notes.
          Tick things off and watch your petals fill as your day comes into bloom.
        </p>
        <label className="field">
          <span>What should we call you?</span>
          <input
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your first name"
            autoComplete="given-name"
          />
        </label>
        <div className="form-row">
          <label className="field">
            <span>Currency</span>
            <select className="select" value={currency} onChange={(e) => setCurrency(e.target.value)}>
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
              value={budget}
              onChange={(e) => setBudget(e.target.value.replace(/[^\d.]/g, ""))}
            />
          </label>
        </div>
        <p className="hint">
          Your routine starts with a few gentle examples. Change them any time from Routine and Skin &amp; hair.
        </p>
        <button type="submit" hidden />
      </form>
    </Sheet>
  );
}
