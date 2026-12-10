"use client";

import type { ReactNode } from "react";
import { Check } from "lucide-react";

/* A tiny, safe formatter for notes: # heading, ## subheading, - list, - [ ] checklist, **bold**. */

function inline(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((p, i) =>
    p.startsWith("**") && p.endsWith("**") && p.length > 4 ? <strong key={i}>{p.slice(2, -2)}</strong> : p,
  );
}

export function stripFormatting(text: string): string {
  return text
    .split("\n")
    .map((l) => l.replace(/^#{1,2}\s+/, "").replace(/^- \[[ xX]\]\s+/, "").replace(/^- /, "· "))
    .join("\n")
    .replace(/\*\*/g, "");
}

export function NoteText({ body, onChange }: { body: string; onChange: (next: string) => void }) {
  const lines = body.split("\n");
  const blocks: ReactNode[] = [];
  let list: ReactNode[] = [];

  const flush = (key: string) => {
    if (list.length) {
      blocks.push(<ul key={`ul-${key}`}>{list}</ul>);
      list = [];
    }
  };

  lines.forEach((line, i) => {
    const check = line.match(/^- \[([ xX])\]\s?(.*)$/);
    if (check) {
      const done = check[1].toLowerCase() === "x";
      list.push(
        <li key={i} className={`check${done ? " is-done" : ""}`}>
          <button
            type="button"
            aria-pressed={done}
            onClick={() => {
              const next = [...lines];
              next[i] = `- [${done ? " " : "x"}] ${check[2]}`;
              onChange(next.join("\n"));
            }}
          >
            <span className={`tick${done ? "" : ""}`} style={done ? { background: "var(--accent)", borderColor: "var(--accent)", color: "#fff" } : undefined} aria-hidden="true">
              {done ? <Check size={13} strokeWidth={3} /> : null}
            </span>
            <span className="txt">{inline(check[2])}</span>
          </button>
        </li>,
      );
      return;
    }
    if (line.startsWith("- ")) {
      list.push(<li key={i}>{inline(line.slice(2))}</li>);
      return;
    }
    flush(String(i));
    if (line.startsWith("## ")) blocks.push(<h3 key={i}>{inline(line.slice(3))}</h3>);
    else if (line.startsWith("# ")) blocks.push(<h2 key={i}>{inline(line.slice(2))}</h2>);
    else if (line.trim()) blocks.push(<p key={i}>{inline(line)}</p>);
  });
  flush("end");

  return <div className="md">{blocks.length ? blocks : <p className="muted">Nothing written yet. Tap Write to start.</p>}</div>;
}
