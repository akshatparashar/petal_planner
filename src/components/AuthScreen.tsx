"use client";

import { useState } from "react";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { LogoMark } from "./Logo";
import { Bloom } from "./Petal";
import { Segmented } from "./ui";
import { usePlanner } from "@/lib/store";

const DEMO_PETALS = [
  { key: "morning", fraction: 1, color: "var(--morning)" },
  { key: "afternoon", fraction: 0.66, color: "var(--afternoon)" },
  { key: "evening", fraction: 0.33, color: "var(--evening)" },
  { key: "care", fraction: 0.8, color: "var(--care)" },
  { key: "work", fraction: 0.5, color: "var(--work)" },
  { key: "move", fraction: 1, color: "var(--move)" },
];

export function AuthScreen() {
  const { signIn } = usePlanner();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isNew = mode === "signup";
  const userOk = /^[a-zA-Z0-9._-]{3,24}$/.test(username.trim());
  const passOk = password.length >= 8;
  const canSubmit = isNew ? userOk && passOk : username.trim() && password;

  const submit = async () => {
    if (!canSubmit || busy) return;
    setBusy(true);
    setError(null);
    const err = await signIn(mode, username.trim(), password);
    setBusy(false);
    if (err) setError(err);
  };

  return (
    <div className="auth">
      <div className="auth-card glass">
        <div className="auth-brand">
          <LogoMark size={34} />
          <span className="brand-name">Petal Planner</span>
        </div>
        <div className="auth-bloom" aria-hidden="true">
          <Bloom petals={DEMO_PETALS} />
        </div>
        <h1 className="auth-title">{isNew ? "Make your planner" : "Welcome back"}</h1>
        <p className="auth-sub">
          {isNew
            ? "Choose a user ID and a password. You'll use them to open your planner on any phone or computer."
            : "Sign in to open your routine, plans and notes."}
        </p>

        <Segmented
          label="Sign in or create an account"
          value={mode}
          onChange={(m) => {
            setMode(m);
            setError(null);
          }}
          options={[
            { value: "signin", label: "Sign in" },
            { value: "signup", label: "Create account" },
          ]}
        />

        <form
          className="form-grid"
          style={{ marginTop: 18 }}
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
          noValidate
        >
          <label className="field">
            <span>User ID</span>
            <input
              className="input"
              name="username"
              value={username}
              onChange={(e) => setUsername(e.target.value.replace(/\s/g, ""))}
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder={isNew ? "e.g. riya.k" : "Your user ID"}
              aria-describedby={isNew ? "user-hint" : undefined}
              required
            />
            {isNew ? (
              <span id="user-hint" className="hint">
                3 to 24 letters or numbers. Dots, dashes and underscores are fine.
              </span>
            ) : null}
          </label>

          <label className="field">
            <span>Password</span>
            <span className="password-wrap">
              <input
                className="input"
                name="password"
                type={show ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={isNew ? "new-password" : "current-password"}
                placeholder={isNew ? "At least 8 characters" : "Your password"}
                aria-describedby={isNew ? "pass-hint" : undefined}
                required
              />
              <button
                type="button"
                className="icon-btn"
                onClick={() => setShow((s) => !s)}
                aria-label={show ? "Hide password" : "Show password"}
                aria-pressed={show}
              >
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </span>
            {isNew ? (
              <span id="pass-hint" className="hint">
                Write it down somewhere safe. There&apos;s no email to reset it.
              </span>
            ) : null}
          </label>

          <p className="auth-error" role="alert" aria-live="assertive">
            {error}
          </p>

          <button type="submit" className="btn btn-primary btn-lg" disabled={!canSubmit || busy}>
            {busy ? <LoaderCircle size={18} className="spin" aria-hidden="true" /> : null}
            {busy ? "One moment…" : isNew ? "Create my planner" : "Sign in"}
          </button>
        </form>

        <p className="auth-foot">
          {isNew ? "Already have an account? " : "New here? "}
          <button
            type="button"
            className="link"
            style={{ border: 0, background: "none", padding: 0 }}
            onClick={() => {
              setMode(isNew ? "signin" : "signup");
              setError(null);
            }}
          >
            {isNew ? "Sign in" : "Create an account"}
          </button>
        </p>
        <p className="auth-foot small">You stay signed in on this device until you sign out.</p>
      </div>
    </div>
  );
}
